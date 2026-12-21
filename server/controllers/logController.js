const Log = require('../models/Log');
const Server = require('../models/Server');
const { AppError } = require('../middleware/errorMiddleware');
const { buildSafeSearchRegex } = require('../utils/escapeRegex');

/**
 * GET /api/logs
 * Supports filtering by level, server, source, search query, sort order, and pagination.
 */
const getLogs = async (req, res, next) => {
  try {
    const {
      level,
      server,
      source,
      search,
      sort = 'desc',
      page = 1,
      limit = 50,
    } = req.query;

    const filter = {};

    if (level && level !== 'All') filter.level = level;
    if (server && server !== 'All') filter.server = server;
    if (source && source !== 'All') filter.source = source;

    if (search && search.trim()) {
      const regex = buildSafeSearchRegex(search);
      filter.$or = [{ message: regex }, { appName: regex }, { serverName: regex }];
    }

    const pageNum = Math.max(1, parseInt(page, 10) || 1);
    const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
    const skip = (pageNum - 1) * limitNum;
    const sortDir = sort === 'asc' ? 1 : -1;

    const [logs, total] = await Promise.all([
      Log.find(filter)
        .sort({ timestamp: sortDir })
        .skip(skip)
        .limit(limitNum)
        .populate('server', 'name serverId environment'),
      Log.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: logs.length,
      total,
      page: pageNum,
      totalPages: Math.ceil(total / limitNum) || 1,
      data: logs,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/logs
 * Allows ingesting a structured log entry (useful for testing/demo).
 */
const createLog = async (req, res, next) => {
  try {
    const { server, appName, level = 'INFO', message, source = 'Application', metadata = null } =
      req.body;

    if (!appName || !message) {
      return next(new AppError('Application name and log message are required.', 400));
    }

    let serverDoc = null;
    if (server) {
      serverDoc = await Server.findById(server);
      if (!serverDoc) {
        return next(new AppError('Referenced server was not found.', 404));
      }
    }

    const log = await Log.create({
      timestamp: new Date(),
      server: serverDoc ? serverDoc._id : null,
      serverName: serverDoc ? serverDoc.name : 'Global',
      appName: String(appName).trim(),
      level,
      message: String(message).trim(),
      source,
      metadata,
      isSimulated: true,
    });

    const populated = await Log.findById(log._id).populate('server', 'name serverId environment');

    res.status(201).json({
      success: true,
      message: 'Log entry created.',
      data: populated,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getLogs,
  createLog,
};
