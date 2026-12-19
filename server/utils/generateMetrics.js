const { thresholds } = require('../config/thresholds');

const clamp = (value, min = 0, max = 100) => {
  return Math.round(Math.max(min, Math.min(max, value)) * 10) / 10;
};

/**
 * Generates a realistic next-step simulated metric snapshot from the previous values.
 * Uses bounded random walks with occasional controlled spikes so threshold-based
 * incident automation can be demonstrated realistically.
 */
const generateSimulatedMetrics = (current = {}, environment = 'Production') => {
  const baseCpu = typeof current.cpuUtilization === 'number' ? current.cpuUtilization : 42;
  const baseMem = typeof current.memoryUtilization === 'number' ? current.memoryUtilization : 55;
  const baseDisk = typeof current.diskUtilization === 'number' ? current.diskUtilization : 48;

  // Production nodes experience slightly wider load fluctuations
  const volatility = environment === 'Production' ? 9 : 6;
  const cpuDrift = (Math.random() - 0.48) * volatility;
  const memDrift = (Math.random() - 0.48) * (volatility * 0.7);
  // Disk grows very slowly with occasional cleanup drops
  const diskDrift = Math.random() < 0.15 ? -Math.random() * 2.5 : Math.random() * 0.8;

  // Occasional simulated traffic spike (~6% chance in Production)
  const spikeChance = environment === 'Production' ? 0.06 : 0.02;
  const cpuSpike = Math.random() < spikeChance ? 18 + Math.random() * 14 : 0;

  return {
    cpuUtilization: clamp(baseCpu + cpuDrift + cpuSpike, 5, 99),
    memoryUtilization: clamp(baseMem + memDrift, 12, 98),
    diskUtilization: clamp(baseDisk + diskDrift, 15, 98),
    networkInMbps: Math.round((20 + Math.random() * 260) * 10) / 10,
    networkOutMbps: Math.round((15 + Math.random() * 180) * 10) / 10,
    isSimulated: true,
  };
};

/**
 * Evaluates server health status using the configured CPU, Memory, and Disk thresholds.
 */
const evaluateServerStatus = ({ cpuUtilization, memoryUtilization, diskUtilization, isOffline = false }) => {
  if (isOffline) return 'Offline';

  if (
    cpuUtilization > thresholds.cpu.critical ||
    memoryUtilization > thresholds.memory.critical ||
    diskUtilization > thresholds.disk.critical
  ) {
    return 'Critical';
  }

  if (
    cpuUtilization > thresholds.cpu.warning ||
    memoryUtilization > thresholds.memory.warning ||
    diskUtilization > thresholds.disk.warning
  ) {
    return 'Warning';
  }

  return 'Healthy';
};

/**
 * Returns a list of critical threshold breaches for automatic incident generation.
 */
const detectCriticalBreaches = ({ cpuUtilization, memoryUtilization, diskUtilization }) => {
  const breaches = [];

  if (cpuUtilization > thresholds.cpu.critical) {
    breaches.push({
      metricType: 'CPU',
      title: 'High CPU Utilization',
      metricValue: cpuUtilization,
      thresholdValue: thresholds.cpu.critical,
      severity: 'Critical',
    });
  }

  if (memoryUtilization > thresholds.memory.critical) {
    breaches.push({
      metricType: 'Memory',
      title: 'High Memory Utilization',
      metricValue: memoryUtilization,
      thresholdValue: thresholds.memory.critical,
      severity: 'Critical',
    });
  }

  if (diskUtilization > thresholds.disk.critical) {
    breaches.push({
      metricType: 'Disk',
      title: 'High Disk Utilization',
      metricValue: diskUtilization,
      thresholdValue: thresholds.disk.critical,
      severity: 'Critical',
    });
  }

  return breaches;
};

module.exports = {
  clamp,
  generateSimulatedMetrics,
  evaluateServerStatus,
  detectCriticalBreaches,
};
