const Deployment = require('../models/Deployment');
const Server = require('../models/Server');
const Log = require('../models/Log');
const { AppError } = require('../middleware/errorMiddleware');
const { generateEntityId, generateCommitHash } = require('../utils/idGenerator');
const { buildSafeSearchRegex } = require('../utils/escapeRegex');
const { simulateDeploymentLifecycle } = require('../services/deploymentService');

/**
 * GET /api/deployments
 * Lists simulated deployments with filtering and computed status totals.
 */
const getDeployments = async (req, res, next) => {
  try {
    const { environment, status, search, page = 1, limit = 50 } = req.query;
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
        { deploymentId: regex },
        { appName: regex },
        { version: regex },
        { branch: regex },
        { commitId: regex },
      ];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(100, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;

    const [deployments, total, statusCounts] = await Promise.all([
      Deployment.find(filter)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum)
        .populate('initiatedBy', 'name email role')
        .populate('targetServer', 'name serverId environment'),
      Deployment.countDocuments(filter),
      Deployment.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
    ]);

    const summary = { Pending: 0, Running: 0, Successful: 0, Failed: 0 };
    for (const item of statusCounts) {
      summary[item._id] = item.count;
    }

    res.status(200).json({
      success: true,
      count: deployments.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      summary,
      data: deployments,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/deployments
 * Creates a new simulated deployment and kicks off asynchronous status progression.
 */
const createDeployment = async (req, res, next) => {
  try {
    const {
      appName,
      environment,
      version,
      branch = 'main',
      commitId,
      targetServer,
      notes = '',
      simulatedOutcome = 'auto',
    } = req.body;

    if (!appName || !environment || !version) {
      return next(new AppError('Application name, environment, and version are required.', 400));
    }

    let serverDoc = null;
    if (targetServer) {
      serverDoc = await Server.findById(targetServer);
      if (!serverDoc) {
        return next(new AppError('Selected target server does not exist.', 404));
      }
    }

    const deployment = await Deployment.create({
      deploymentId: generateEntityId('DEP'),
      appName: String(appName).trim(),
      environment,
      version: String(version).trim(),
      branch: String(branch).trim(),
      commitId: commitId && String(commitId).trim().length >= 6
        ? String(commitId).trim()
        : generateCommitHash(),
      status: 'Pending',
      targetServer: serverDoc ? serverDoc._id : null,
      initiatedBy: req.user._id,
      initiatedByName: req.user.name,
      notes: String(notes).trim(),
      logs: [
        {
          step: 'QUEUED',
          message: `[SIMULATED] Deployment queued by ${req.user.name} for ${environment}.`,
        },
      ],
      isSimulated: true,
      startTime: new Date(),
    });

    await Log.create({
      server: serverDoc ? serverDoc._id : null,
      serverName: serverDoc ? serverDoc.name : environment,
      appName: deployment.appName,
      level: 'INFO',
      source: 'Deployment',
      message: `[SIMULATED] Created deployment ${deployment.deploymentId} (${deployment.appName} ${deployment.version}) by ${req.user.name}.`,
      isSimulated: true,
    });

    // Start async simulation unless explicitly disabled via env (useful in unit tests)
    if (req.body.skipSimulation !== true) {
      const outcome = ['Successful', 'Failed', 'auto'].includes(simulatedOutcome)
        ? simulatedOutcome
        : 'auto';
      simulateDeploymentLifecycle(deployment._id, outcome);
    }

    const populated = await Deployment.findById(deployment._id)
      .populate('initiatedBy', 'name email role')
      .populate('targetServer', 'name serverId environment');

    res.status(201).json({
      success: true,
      message: 'Simulated deployment initiated.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/deployments/:id
 */
const getDeploymentById = async (req, res, next) => {
  try {
    const deployment = await Deployment.findById(req.params.id)
      .populate('initiatedBy', 'name email role')
      .populate('targetServer', 'name serverId hostname environment');

    if (!deployment) {
      return next(new AppError('Deployment not found.', 404));
    }

    res.status(200).json({
      success: true,
      data: deployment,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDeployments,
  createDeployment,
  getDeploymentById,
};
