/**
 * Central configuration for simulated monitoring thresholds.
 * Values are loaded from environment variables with sensible defaults
 * matching the project requirements.
 */
const thresholds = {
  cpu: {
    warning: Number(process.env.THRESHOLD_CPU_WARNING) || 75,
    critical: Number(process.env.THRESHOLD_CPU_CRITICAL) || 90,
  },
  memory: {
    warning: Number(process.env.THRESHOLD_MEMORY_WARNING) || 75,
    critical: Number(process.env.THRESHOLD_MEMORY_CRITICAL) || 90,
  },
  disk: {
    warning: Number(process.env.THRESHOLD_DISK_WARNING) || 80,
    critical: Number(process.env.THRESHOLD_DISK_CRITICAL) || 90,
  },
};

const getMonitoringIntervalMs = () => {
  const parsed = Number(process.env.MONITORING_INTERVAL_MS);
  // Enforce a safe minimum of 5 seconds to avoid overloading the DB
  return Number.isFinite(parsed) && parsed >= 5000 ? parsed : 30000;
};

module.exports = {
  thresholds,
  getMonitoringIntervalMs,
};
