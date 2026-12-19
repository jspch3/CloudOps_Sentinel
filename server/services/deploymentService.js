const Deployment = require('../models/Deployment');
const Log = require('../models/Log');

/**
 * Tracks active simulation timers so they can be cleared on graceful shutdown.
 */
const activeTimers = new Set();

const schedule = (fn, delayMs) => {
  const timer = setTimeout(async () => {
    activeTimers.delete(timer);
    try {
      await fn();
    } catch (err) {
      console.error('[DEPLOYMENT-SIM] Error during simulated pipeline:', err.message);
    }
  }, delayMs);

  if (typeof timer.unref === 'function') {
    timer.unref();
  }
  activeTimers.add(timer);
};

/**
 * Simulates a CI/CD deployment lifecycle asynchronously:
 * Pending -> Running (~1.5s) -> Successful / Failed (~5s).
 *
 * IMPORTANT: No real build, containerization, or cloud deployment occurs.
 *
 * @param {string} deploymentObjectId - MongoDB _id of the Deployment document
 * @param {'auto'|'Successful'|'Failed'} simulatedOutcome - Optional forced outcome for testing/demo
 */
const simulateDeploymentLifecycle = (deploymentObjectId, simulatedOutcome = 'auto') => {
  // Step 1: Move Pending -> Running
  schedule(async () => {
    const dep = await Deployment.findById(deploymentObjectId).populate('targetServer', 'name');
    if (!dep || dep.status !== 'Pending') return;

    dep.status = 'Running';
    dep.logs.push(
      { step: 'CHECKOUT', message: `[SIMULATED] Checked out branch '${dep.branch}' at commit ${dep.commitId}` },
      { step: 'BUILD', message: `[SIMULATED] Built artifact for ${dep.appName} ${dep.version}` },
      { step: 'DEPLOY', message: `[SIMULATED] Rolling out to ${dep.environment} environment...` }
    );
    await dep.save();

    await Log.create({
      server: dep.targetServer?._id || null,
      serverName: dep.targetServer?.name || dep.environment,
      appName: dep.appName,
      level: 'INFO',
      source: 'Deployment',
      message: `[SIMULATED] Deployment ${dep.deploymentId} (${dep.appName} ${dep.version}) is now Running in ${dep.environment}.`,
      isSimulated: true,
    });
  }, 1500);

  // Step 2: Move Running -> Successful or Failed
  schedule(async () => {
    const dep = await Deployment.findById(deploymentObjectId).populate('targetServer', 'name');
    if (!dep || (dep.status !== 'Running' && dep.status !== 'Pending')) return;

    const shouldSucceed =
      simulatedOutcome === 'Successful'
        ? true
        : simulatedOutcome === 'Failed'
          ? false
          : Math.random() < 0.8; // 80% success rate by default

    dep.status = shouldSucceed ? 'Successful' : 'Failed';
    dep.completionTime = new Date();
    dep.logs.push(
      shouldSucceed
        ? {
            step: 'HEALTH_CHECK',
            message: `[SIMULATED] Health checks passed. ${dep.appName} ${dep.version} is live.`,
          }
        : {
            step: 'ROLLBACK',
            message: `[SIMULATED] Health check timed out. Triggered automatic rollback for ${dep.appName}.`,
          }
    );
    await dep.save();

    await Log.create({
      server: dep.targetServer?._id || null,
      serverName: dep.targetServer?.name || dep.environment,
      appName: dep.appName,
      level: shouldSucceed ? 'INFO' : 'ERROR',
      source: 'Deployment',
      message: `[SIMULATED] Deployment ${dep.deploymentId} (${dep.appName} ${dep.version}) finished with status: ${dep.status}.`,
      isSimulated: true,
    });
  }, 5000);
};

const clearDeploymentTimers = () => {
  for (const timer of activeTimers) {
    clearTimeout(timer);
  }
  activeTimers.clear();
};

module.exports = {
  simulateDeploymentLifecycle,
  clearDeploymentTimers,
};
