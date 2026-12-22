const Server = require('../models/Server');
const Incident = require('../models/Incident');
const Deployment = require('../models/Deployment');
const Metric = require('../models/Metric');
const { thresholds } = require('../config/thresholds');
const { calculateFleetCostSummary } = require('../utils/costCalculator');
const { runMonitoringCycle } = require('../services/monitoringService');

/**
 * GET /api/dashboard/stats
 * Calculates all dashboard KPIs dynamically from MongoDB collections.
 * Nothing is hardcoded.
 */
const getDashboardStats = async (_req, res, next) => {
  try {
    const [
      servers,
      incidentSeverityAgg,
      incidentStatusAgg,
      deploymentStatusAgg,
      deploymentEnvAgg,
    ] = await Promise.all([
      Server.find().select('status cpuUtilization memoryUtilization diskUtilization environment'),
      Incident.aggregate([{ $group: { _id: '$severity', count: { $sum: 1 } } }]),
      Incident.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Deployment.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Deployment.aggregate([
        {
          $group: {
            _id: { environment: '$environment', status: '$status' },
            count: { $sum: 1 },
          },
        },
      ]),
    ]);

    const totalServers = servers.length;
    const healthyServers = servers.filter((s) => s.status === 'Healthy').length;
    const warningServers = servers.filter((s) => s.status === 'Warning').length;
    const criticalServers = servers.filter((s) => s.status === 'Critical').length;
    const offlineServers = servers.filter((s) => s.status === 'Offline').length;
    const unhealthyServers = warningServers + criticalServers + offlineServers;

    // Average utilization across non-offline servers
    const activeServers = servers.filter((s) => s.status !== 'Offline');
    const avgCpu = activeServers.length
      ? Math.round(
          (activeServers.reduce((sum, s) => sum + s.cpuUtilization, 0) / activeServers.length) * 10
        ) / 10
      : 0;
    const avgMemory = activeServers.length
      ? Math.round(
          (activeServers.reduce((sum, s) => sum + s.memoryUtilization, 0) / activeServers.length) *
            10
        ) / 10
      : 0;
    const avgDisk = activeServers.length
      ? Math.round(
          (activeServers.reduce((sum, s) => sum + s.diskUtilization, 0) / activeServers.length) *
            10
        ) / 10
      : 0;

    // Incident counts
    const incStatusMap = { Open: 0, Investigating: 0, Resolved: 0 };
    for (const row of incidentStatusAgg) incStatusMap[row._id] = row.count;
    const activeIncidents = incStatusMap.Open + incStatusMap.Investigating;

    const incSeverityMap = { Low: 0, Medium: 0, High: 0, Critical: 0 };
    for (const row of incidentSeverityAgg) incSeverityMap[row._id] = row.count;
    const incidentDistribution = Object.entries(incSeverityMap).map(([name, value]) => ({
      name,
      value,
    }));

    // Deployment counts & success rate
    const depStatusMap = { Pending: 0, Running: 0, Successful: 0, Failed: 0 };
    for (const row of deploymentStatusAgg) depStatusMap[row._id] = row.count;
    const completedDeployments = depStatusMap.Successful + depStatusMap.Failed;
    const deploymentSuccessRate = completedDeployments
      ? Math.round((depStatusMap.Successful / completedDeployments) * 1000) / 10
      : 100;

    // Deployment history grouped by environment for stacked/grouped bar chart
    const envBuckets = {
      Development: { environment: 'Development', Successful: 0, Failed: 0, Running: 0 },
      Testing: { environment: 'Testing', Successful: 0, Failed: 0, Running: 0 },
      Production: { environment: 'Production', Successful: 0, Failed: 0, Running: 0 },
    };
    for (const row of deploymentEnvAgg) {
      const env = row._id.environment;
      const st = row._id.status;
      if (envBuckets[env]) {
        if (st === 'Successful') envBuckets[env].Successful += row.count;
        else if (st === 'Failed') envBuckets[env].Failed += row.count;
        else envBuckets[env].Running += row.count;
      }
    }

    // Weighted Infrastructure Health Score (0-100) derived from real DB state
    const serverHealthComponent = totalServers
      ? ((healthyServers * 100 + warningServers * 65 + criticalServers * 20) / totalServers)
      : 100;
    const incidentPenalty = Math.min(25, incSeverityMap.Critical * 5 + activeIncidents * 2);
    const infrastructureHealthScore = Math.max(
      0,
      Math.min(100, Math.round(serverHealthComponent - incidentPenalty * 0.4))
    );

    res.status(200).json({
      success: true,
      isSimulated: true,
      data: {
        servers: {
          total: totalServers,
          healthy: healthyServers,
          warning: warningServers,
          critical: criticalServers,
          offline: offlineServers,
          unhealthy: unhealthyServers,
          avgCpu,
          avgMemory,
          avgDisk,
        },
        incidents: {
          total: incStatusMap.Open + incStatusMap.Investigating + incStatusMap.Resolved,
          active: activeIncidents,
          open: incStatusMap.Open,
          investigating: incStatusMap.Investigating,
          resolved: incStatusMap.Resolved,
          bySeverity: incidentDistribution,
        },
        deployments: {
          total:
            depStatusMap.Pending +
            depStatusMap.Running +
            depStatusMap.Successful +
            depStatusMap.Failed,
          ...depStatusMap,
          successRate: deploymentSuccessRate,
          byEnvironment: Object.values(envBuckets),
        },
        infrastructureHealthScore,
        thresholds,
      },
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/metrics
 * Returns time-series utilization points averaged across all servers
 * (or for one specific server when `?serverId=<id>` is passed).
 */
const getDashboardMetrics = async (req, res, next) => {
  try {
    const { serverId, limit = 16 } = req.query;
    const pointLimit = Math.min(60, Math.max(5, parseInt(limit, 10) || 16));

    let series = [];

    if (serverId) {
      const rows = await Metric.find({ server: serverId })
        .sort({ recordedAt: -1 })
        .limit(pointLimit);

      series = rows.reverse().map((m) => ({
        timestamp: m.recordedAt,
        label: new Date(m.recordedAt).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        cpu: m.cpuUtilization,
        memory: m.memoryUtilization,
        disk: m.diskUtilization,
        networkIn: m.networkInMbps,
        networkOut: m.networkOutMbps,
      }));
    } else {
      // Bucket metrics into 5-minute intervals for clean aggregated overview charts
      const bucketMs = 5 * 60 * 1000;
      const aggregated = await Metric.aggregate([
        { $sort: { recordedAt: -1 } },
        {
          $group: {
            _id: {
              $toDate: {
                $subtract: [
                  { $toLong: '$recordedAt' },
                  { $mod: [{ $toLong: '$recordedAt' }, bucketMs] },
                ],
              },
            },
            cpu: { $avg: '$cpuUtilization' },
            memory: { $avg: '$memoryUtilization' },
            disk: { $avg: '$diskUtilization' },
            networkIn: { $avg: '$networkInMbps' },
            networkOut: { $avg: '$networkOutMbps' },
          },
        },
        { $sort: { _id: -1 } },
        { $limit: pointLimit },
      ]);

      series = aggregated.reverse().map((row) => ({
        timestamp: row._id,
        label: new Date(row._id).toLocaleTimeString([], {
          hour: '2-digit',
          minute: '2-digit',
        }),
        cpu: Math.round(row.cpu * 10) / 10,
        memory: Math.round(row.memory * 10) / 10,
        disk: Math.round(row.disk * 10) / 10,
        networkIn: Math.round((row.networkIn || 0) * 10) / 10,
        networkOut: Math.round((row.networkOut || 0) * 10) / 10,
      }));
    }

    res.status(200).json({
      success: true,
      isSimulated: true,
      count: series.length,
      data: series,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * POST /api/dashboard/simulate-tick
 * Manually runs one simulated monitoring cycle and returns what changed.
 */
const triggerMonitoringTick = async (_req, res, next) => {
  try {
    const result = await runMonitoringCycle();
    res.status(200).json({
      success: true,
      isSimulated: true,
      message: result.skipped
        ? 'A monitoring cycle is already running.'
        : `Simulated monitoring updated ${result.updatedServers} server(s) and created ${result.incidentsCreated} new auto-incident(s).`,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/**
 * GET /api/dashboard/costs
 * Returns simulated monthly/annual cloud cost breakdown and right-sizing hints.
 */
const getDashboardCosts = async (_req, res, next) => {
  try {
    const servers = await Server.find().select(
      'serverId name environment region instanceType estimatedMonthlyCost cpuUtilization memoryUtilization status'
    );
    const summary = calculateFleetCostSummary(servers);

    res.status(200).json({
      success: true,
      isSimulated: true,
      data: summary,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardStats,
  getDashboardMetrics,
  getDashboardCosts,
  triggerMonitoringTick,
};
