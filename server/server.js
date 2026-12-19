require('dotenv').config();

const app = require('./app');
const connectDB = require('./config/db');
const {
  startMonitoringScheduler,
  stopMonitoringScheduler,
} = require('./services/monitoringService');
const { clearDeploymentTimers } = require('./services/deploymentService');

const PORT = Number(process.env.PORT) || 5000;

let server;

const startServer = async () => {
  try {
    await connectDB();

    server = app.listen(PORT, () => {
      console.log(`========================================================`);
      console.log(` CloudOps Sentinel API running on http://localhost:${PORT}`);
      console.log(` Mode: Educational Simulation (no live cloud connected)`);
      console.log(`========================================================`);
    });

    startMonitoringScheduler();
  } catch (error) {
    console.error(`[STARTUP] Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

// Graceful shutdown handling
const shutdown = (signal) => {
  console.log(`\n[SHUTDOWN] Received ${signal}. Closing server gracefully...`);
  stopMonitoringScheduler();
  clearDeploymentTimers();
  if (server) {
    server.close(() => {
      console.log('[SHUTDOWN] HTTP server closed.');
      process.exit(0);
    });
  } else {
    process.exit(0);
  }
};

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer();
