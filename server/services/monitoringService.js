const Server = require('../models/Server');
const Metric = require('../models/Metric');
const Log = require('../models/Log');
const { getMonitoringIntervalMs } = require('../config/thresholds');
const { generateSimulatedMetrics, evaluateServerStatus } = require('../utils/generateMetrics');
const { checkAndCreateAutoIncidents, checkAndLogRecoveries } = require('./incidentService');

let monitoringTimer = null;
let isCycleRunning = false;

/**
 * Runs one simulated monitoring tick across all non-offline servers.
 * Stores historical Metric snapshots, recalculates health status, logs
 * notable events, and triggers automatic incident creation when thresholds break.
 */
const runMonitoringCycle = async () => {
  if (isCycleRunning) return { skipped: true, updatedServers: 0, incidentsCreated: 0 };

  isCycleRunning = true;
  let updatedServers = 0;
  let incidentsCreated = 0;

  try {
    const servers = await Server.find({ status: { $ne: 'Offline' } });

    for (const server of servers) {
      const nextMetrics = generateSimulatedMetrics(
        {
          cpuUtilization: server.cpuUtilization,
          memoryUtilization: server.memoryUtilization,
          diskUtilization: server.diskUtilization,
        },
        server.environment
      );

      const previousStatus = server.status;
      const nextStatus = evaluateServerStatus(nextMetrics);

      // Update server snapshot
      server.cpuUtilization = nextMetrics.cpuUtilization;
      server.memoryUtilization = nextMetrics.memoryUtilization;
      server.diskUtilization = nextMetrics.diskUtilization;
      server.status = nextStatus;
      server.lastCheckedAt = new Date();
      server.isSimulated = true;
      await server.save();

      // Store historical time-series data point
      await Metric.create({
        server: server._id,
        ...nextMetrics,
        recordedAt: new Date(),
      });

      // Automatically generate incidents on critical breaches (with deduplication)
      const created = await checkAndCreateAutoIncidents(server, nextMetrics);
      incidentsCreated += created.length;

      // Log simulated recovery readings without silently closing unresolved incidents
      await checkAndLogRecoveries(server, nextMetrics);

      // Log status transitions so the centralized log feed stays meaningful
      if (previousStatus !== nextStatus) {
        const level =
          nextStatus === 'Critical' ? 'ERROR' : nextStatus === 'Warning' ? 'WARNING' : 'INFO';
        await Log.create({
          server: server._id,
          serverName: server.name,
          appName: 'sentinel-monitor',
          level,
          source: 'Monitoring',
          message: `Server ${server.name} transitioned from ${previousStatus} to ${nextStatus} (CPU ${nextMetrics.cpuUtilization}%, RAM ${nextMetrics.memoryUtilization}%, Disk ${nextMetrics.diskUtilization}%) [Simulated]`,
          isSimulated: true,
        });
      }

      updatedServers += 1;
    }

    return { skipped: false, updatedServers, incidentsCreated };
  } catch (error) {
    console.error('[MONITORING] Cycle failed:', error.message);
    return { skipped: false, updatedServers, incidentsCreated, error: error.message };
  } finally {
    isCycleRunning = false;
  }
};

const startMonitoringScheduler = () => {
  if (process.env.MONITORING_ENABLED === 'false') {
    console.log('[MONITORING] Simulated monitoring scheduler is disabled via env.');
    return;
  }

  if (monitoringTimer) return;

  const intervalMs = getMonitoringIntervalMs();
  console.log(`[MONITORING] Starting simulated monitoring loop (every ${intervalMs / 1000}s).`);

  monitoringTimer = setInterval(() => {
    runMonitoringCycle().catch((err) => {
      console.error('[MONITORING] Unexpected scheduler error:', err.message);
    });
  }, intervalMs);

  // Do not prevent Node from exiting cleanly during tests/shutdowns
  if (typeof monitoringTimer.unref === 'function') {
    monitoringTimer.unref();
  }
};

const stopMonitoringScheduler = () => {
  if (monitoringTimer) {
    clearInterval(monitoringTimer);
    monitoringTimer = null;
    console.log('[MONITORING] Stopped simulated monitoring loop.');
  }
};

module.exports = {
  runMonitoringCycle,
  startMonitoringScheduler,
  stopMonitoringScheduler,
};
