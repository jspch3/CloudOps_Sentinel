const Server = require('../models/Server');
const Metric = require('../models/Metric');
const Incident = require('../models/Incident');
const Log = require('../models/Log');
const { AppError } = require('../middleware/errorMiddleware');
const { generateEntityId } = require('../utils/idGenerator');
const { evaluateServerStatus } = require('../utils/generateMetrics');
const { buildSafeSearchRegex } = require('../utils/escapeRegex');
const { inferInstanceType, estimateServerMonthlyCost } = require('../utils/costCalculator');
const { checkAndCreateAutoIncidents } = require('../services/incidentService');

/**
 * GET /api/servers
 * Supports search, environment filter, status filter, and pagination.
 */
const getServers = async (req, res, next) => {
  try {
    const { search, environment, status, page = 1, limit = 50 } = req.query;
    const filter = {};

    if (environment && environment !== 'All') {
      filter.environment = environment;
    }

    if (status && status !== 'All') {
      filter.status = status;
    }

    if (search && search.trim()) {
      const regex = buildSafeSearchRegex(search);
      filter.$or = [
        { name: regex },
        { serverId: regex },
        { hostname: regex },
        { ipAddress: regex },
        { os: regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [servers, total] = await Promise.all([
      Server.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('createdBy', 'name email'),
      Server.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: servers.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      data: servers,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/servers  (ADMIN only)
 */
const createServer = async (req, res, next) => {
  try {
    const {
      name,
      serverId,
      hostname,
      ipAddress,
      os,
      environment,
      region,
      instanceType,
      cpuUtilization = 35,
      memoryUtilization = 45,
      diskUtilization = 40,
      status,
    } = req.body;

    if (!name || !hostname || !ipAddress || !os || !environment) {
      return next(
        new AppError('Name, hostname, IP address, operating system, and environment are required.', 400)
      );
    }

    const metrics = {
      cpuUtilization: Number(cpuUtilization),
      memoryUtilization: Number(memoryUtilization),
      diskUtilization: Number(diskUtilization),
    };

    const computedStatus =
      status === 'Offline' ? 'Offline' : evaluateServerStatus({ ...metrics, isOffline: false });

    const resolvedRegion = region ? String(region).trim() : 'ap-south-1';
    const resolvedTier = instanceType || inferInstanceType(environment);
    const estimatedMonthlyCost = estimateServerMonthlyCost({
      instanceType: resolvedTier,
      environment,
      region: resolvedRegion,
      status: computedStatus,
    });

    const server = await Server.create({
      serverId: serverId ? String(serverId).trim().toUpperCase() : generateEntityId('SRV'),
      name: String(name).trim(),
      hostname: String(hostname).trim().toLowerCase(),
      ipAddress: String(ipAddress).trim(),
      os: String(os).trim(),
      environment,
      region: resolvedRegion,
      instanceType: resolvedTier,
      estimatedMonthlyCost,
      ...metrics,
      status: computedStatus,
      availability: computedStatus === 'Offline' ? 0 : 99.9,
      isSimulated: true,
      lastCheckedAt: new Date(),
      createdBy: req.user._id,
    });

    await Metric.create({
      server: server._id,
      ...metrics,
      networkInMbps: 42.5,
      networkOutMbps: 28.3,
      isSimulated: true,
      recordedAt: new Date(),
    });

    await Log.create({
      server: server._id,
      serverName: server.name,
      appName: 'sentinel-inventory',
      level: 'INFO',
      source: 'System',
      message: `Registered server ${server.name} (${server.serverId}) in ${server.environment} by ${req.user.email} [Simulated].`,
      isSimulated: true,
    });

    if (computedStatus !== 'Offline') {
      await checkAndCreateAutoIncidents(server, metrics);
    }

    res.status(201).json({
      success: true,
      message: 'Server registered successfully.',
      data: server,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/servers/:id
 * Returns server details along with recent metric history and active incidents.
 */
const getServerById = async (req, res, next) => {
  try {
    const server = await Server.findById(req.params.id).populate('createdBy', 'name email');

    if (!server) {
      return next(new AppError('Server not found.', 404));
    }

    const [metrics, incidents, logs] = await Promise.all([
      Metric.find({ server: server._id }).sort({ recordedAt: -1 }).limit(30),
      Incident.find({ server: server._id })
        .sort({ createdAt: -1 })
        .limit(10)
        .populate('assignedTo', 'name email'),
      Log.find({ server: server._id }).sort({ timestamp: -1 }).limit(15),
    ]);

    res.status(200).json({
      success: true,
      data: {
        ...server.toJSON(),
        recentMetrics: metrics.reverse(),
        recentIncidents: incidents,
        recentLogs: logs,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * PUT /api/servers/:id  (ADMIN only)
 */
const updateServer = async (req, res, next) => {
  try {
    const server = await Server.findById(req.params.id);
    if (!server) {
      return next(new AppError('Server not found.', 404));
    }

    const allowedFields = [
      'name',
      'hostname',
      'ipAddress',
      'os',
      'environment',
      'region',
      'instanceType',
      'cpuUtilization',
      'memoryUtilization',
      'diskUtilization',
      'availability',
      'status',
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        server[field] = req.body[field];
      }
    }

    // Preserve Offline state unless status is explicitly changed away from Offline
    const isOffline =
      req.body.status !== undefined ? req.body.status === 'Offline' : server.status === 'Offline';
    server.status = evaluateServerStatus({
      cpuUtilization: server.cpuUtilization,
      memoryUtilization: server.memoryUtilization,
      diskUtilization: server.diskUtilization,
      isOffline,
    });
    server.estimatedMonthlyCost = estimateServerMonthlyCost({
      instanceType: server.instanceType || inferInstanceType(server.environment),
      environment: server.environment,
      region: server.region,
      status: server.status,
    });
    server.lastCheckedAt = new Date();

    await server.save();

    // Record a new metric snapshot whenever utilization values are explicitly updated
    const metricUpdated =
      req.body.cpuUtilization !== undefined ||
      req.body.memoryUtilization !== undefined ||
      req.body.diskUtilization !== undefined;

    if (metricUpdated && !isOffline) {
      await Metric.create({
        server: server._id,
        cpuUtilization: server.cpuUtilization,
        memoryUtilization: server.memoryUtilization,
        diskUtilization: server.diskUtilization,
        isSimulated: true,
        recordedAt: new Date(),
      });

      await checkAndCreateAutoIncidents(server, {
        cpuUtilization: server.cpuUtilization,
        memoryUtilization: server.memoryUtilization,
        diskUtilization: server.diskUtilization,
      });
    }

    res.status(200).json({
      success: true,
      message: 'Server updated successfully.',
      data: server,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * DELETE /api/servers/:id  (ADMIN only)
 */
const deleteServer = async (req, res, next) => {
  try {
    const server = await Server.findById(req.params.id);
    if (!server) {
      return next(new AppError('Server not found.', 404));
    }

    await Promise.all([
      Metric.deleteMany({ server: server._id }),
      Incident.deleteMany({ server: server._id }),
      Server.deleteOne({ _id: server._id }),
    ]);

    await Log.create({
      serverName: server.name,
      appName: 'sentinel-inventory',
      level: 'WARNING',
      source: 'System',
      message: `Removed server ${server.name} (${server.serverId}) and its associated metrics/incidents by ${req.user.email}.`,
      isSimulated: true,
    });

    res.status(200).json({
      success: true,
      message: `Server '${server.name}' deleted successfully.`,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getServers,
  createServer,
  getServerById,
  updateServer,
  deleteServer,
};
