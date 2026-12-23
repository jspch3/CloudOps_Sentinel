require('dotenv').config();

const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Server = require('../models/Server');
const Metric = require('../models/Metric');
const Deployment = require('../models/Deployment');
const Incident = require('../models/Incident');
const Log = require('../models/Log');
const { evaluateServerStatus, clamp } = require('../utils/generateMetrics');
const { inferInstanceType, estimateServerMonthlyCost } = require('../utils/costCalculator');

/**
 * Seeds MongoDB with fictional demonstration data for CloudOps Sentinel.
 * Run with: npm run seed
 *
 * NOTE: All servers, metrics, deployments, incidents, and logs are purely
 * fictional simulation data for educational/assessment demonstration.
 */
const seedDatabase = async () => {
  await connectDB();

  console.log('[SEED] Clearing existing collections...');
  await Promise.all([
    User.deleteMany({}),
    Server.deleteMany({}),
    Metric.deleteMany({}),
    Deployment.deleteMany({}),
    Incident.deleteMany({}),
    Log.deleteMany({}),
  ]);

  console.log('[SEED] Creating demo users...');
  const adminPassword = process.env.DEMO_ADMIN_PASSWORD || 'Admin@1234';
  const engineerPassword = process.env.DEMO_ENGINEER_PASSWORD || 'Engineer@1234';

  const admin = await User.create({
    name: 'Surya',
    email: 'admin@cloudops.local',
    password: adminPassword,
    role: 'ADMIN',
    jobTitle: 'Lead DevOps Architect',
  });

  const engineer = await User.create({
    name: 'Manasa',
    email: 'engineer@cloudops.local',
    password: engineerPassword,
    role: 'ENGINEER',
    jobTitle: 'Site Reliability Engineer',
  });

  const ruhulla = await User.create({
    name: 'Ruhulla',
    email: 'ruhulla@cloudops.local',
    password: engineerPassword,
    role: 'ENGINEER',
    jobTitle: 'Cloud Operations Engineer',
  });

  const teja = await User.create({
    name: 'Teja',
    email: 'teja@cloudops.local',
    password: engineerPassword,
    role: 'ENGINEER',
    jobTitle: 'DevOps Engineer',
  });

  console.log('[SEED] Creating 9 sample servers...');
  const serverDefinitions = [
    {
      serverId: 'SRV-1001',
      name: 'Production-01',
      hostname: 'prod-api-01.sentinel.internal',
      ipAddress: '10.14.1.11',
      os: 'Ubuntu 22.04 LTS',
      environment: 'Production',
      region: 'ap-south-1',
      cpuUtilization: 93.4,
      memoryUtilization: 84.2,
      diskUtilization: 71.5,
      availability: 99.42,
    },
    {
      serverId: 'SRV-1002',
      name: 'Production-02',
      hostname: 'prod-api-02.sentinel.internal',
      ipAddress: '10.14.1.12',
      os: 'Ubuntu 22.04 LTS',
      environment: 'Production',
      region: 'ap-south-1',
      cpuUtilization: 62.1,
      memoryUtilization: 68.4,
      diskUtilization: 54.0,
      availability: 99.98,
    },
    {
      serverId: 'SRV-1003',
      name: 'DB-Primary-01',
      hostname: 'prod-db-01.sentinel.internal',
      ipAddress: '10.14.2.21',
      os: 'Red Hat Enterprise Linux 9',
      environment: 'Production',
      region: 'ap-south-1',
      cpuUtilization: 78.6,
      memoryUtilization: 91.2,
      diskUtilization: 82.7,
      availability: 99.85,
    },
    {
      serverId: 'SRV-1004',
      name: 'Cache-Redis-01',
      hostname: 'prod-redis-01.sentinel.internal',
      ipAddress: '10.14.2.35',
      os: 'Alpine Linux 3.19',
      environment: 'Production',
      region: 'us-east-1',
      cpuUtilization: 41.3,
      memoryUtilization: 77.8,
      diskUtilization: 33.2,
      availability: 99.99,
    },
    {
      serverId: 'SRV-1005',
      name: 'Gateway-Edge-01',
      hostname: 'edge-gw-01.sentinel.internal',
      ipAddress: '10.14.3.10',
      os: 'Debian 12 Bookworm',
      environment: 'Production',
      region: 'eu-west-1',
      cpuUtilization: 53.7,
      memoryUtilization: 49.5,
      diskUtilization: 41.9,
      availability: 99.95,
    },
    {
      serverId: 'SRV-1006',
      name: 'Staging-App-01',
      hostname: 'stg-app-01.sentinel.internal',
      ipAddress: '10.24.1.14',
      os: 'Ubuntu 22.04 LTS',
      environment: 'Testing',
      region: 'ap-south-1',
      cpuUtilization: 44.8,
      memoryUtilization: 52.3,
      diskUtilization: 60.4,
      availability: 99.7,
    },
    {
      serverId: 'SRV-1007',
      name: 'QA-Runner-02',
      hostname: 'qa-runner-02.sentinel.internal',
      ipAddress: '10.24.1.29',
      os: 'Ubuntu 24.04 LTS',
      environment: 'Testing',
      region: 'us-east-1',
      cpuUtilization: 81.2,
      memoryUtilization: 63.9,
      diskUtilization: 92.4,
      availability: 98.9,
    },
    {
      serverId: 'SRV-1008',
      name: 'Dev-Sandbox-01',
      hostname: 'dev-box-01.sentinel.internal',
      ipAddress: '10.34.0.15',
      os: 'Ubuntu 22.04 LTS',
      environment: 'Development',
      region: 'ap-south-1',
      cpuUtilization: 28.4,
      memoryUtilization: 39.1,
      diskUtilization: 47.6,
      availability: 99.6,
    },
    {
      serverId: 'SRV-1009',
      name: 'Dev-Worker-Legacy',
      hostname: 'dev-legacy-01.sentinel.internal',
      ipAddress: '10.34.0.88',
      os: 'CentOS Stream 8',
      environment: 'Development',
      region: 'eu-west-1',
      cpuUtilization: 0,
      memoryUtilization: 0,
      diskUtilization: 64.0,
      availability: 0,
      isOffline: true,
    },
  ];

  const servers = await Server.insertMany(
    serverDefinitions.map((def) => {
      const { isOffline, ...rest } = def;
      const computedStatus = evaluateServerStatus({ ...rest, isOffline });
      const instanceType = rest.instanceType || inferInstanceType(rest.environment);
      return {
        ...rest,
        instanceType,
        estimatedMonthlyCost: estimateServerMonthlyCost({
          instanceType,
          environment: rest.environment,
          region: rest.region,
          status: computedStatus,
        }),
        status: computedStatus,
        isSimulated: true,
        lastCheckedAt: new Date(),
        createdBy: admin._id,
      };
    })
  );

  console.log('[SEED] Generating historical metric snapshots...');
  const metricDocs = [];
  const now = Date.now();
  const pointsPerServer = 12;
  const intervalMs = 5 * 60 * 1000; // 5-minute intervals spanning the past hour

  for (const srv of servers) {
    if (srv.status === 'Offline') continue;
    for (let i = pointsPerServer - 1; i >= 0; i -= 1) {
      const recordedAt = new Date(now - i * intervalMs);
      const wave = Math.sin((i + servers.indexOf(srv)) * 0.7) * 8;
      const noise = (Math.random() - 0.5) * 6;
      metricDocs.push({
        server: srv._id,
        cpuUtilization: i === 0 ? srv.cpuUtilization : clamp(srv.cpuUtilization - wave + noise, 8, 98),
        memoryUtilization: i === 0 ? srv.memoryUtilization : clamp(srv.memoryUtilization - wave * 0.4 + noise * 0.5, 18, 97),
        diskUtilization: i === 0 ? srv.diskUtilization : clamp(srv.diskUtilization - i * 0.25, 15, 98),
        networkInMbps: Math.round((45 + Math.random() * 190) * 10) / 10,
        networkOutMbps: Math.round((30 + Math.random() * 140) * 10) / 10,
        isSimulated: true,
        recordedAt,
      });
    }
  }
  await Metric.insertMany(metricDocs);

  console.log('[SEED] Creating 12 sample deployments...');
  const hoursAgo = (h) => new Date(now - h * 60 * 60 * 1000);
  const deploymentDefs = [
    {
      deploymentId: 'DEP-2001',
      appName: 'sentinel-api-gateway',
      environment: 'Production',
      version: 'v2.4.1',
      branch: 'main',
      commitId: 'a81f3c2d',
      status: 'Successful',
      targetServer: servers[4]._id,
      initiatedBy: admin._id,
      initiatedByName: admin.name,
      startTime: hoursAgo(2),
      completionTime: hoursAgo(1.92),
      notes: 'Rate limiter tuning release',
    },
    {
      deploymentId: 'DEP-2002',
      appName: 'billing-service',
      environment: 'Production',
      version: 'v1.9.0',
      branch: 'release/1.9',
      commitId: '7e21bc09',
      status: 'Successful',
      targetServer: servers[1]._id,
      initiatedBy: engineer._id,
      initiatedByName: engineer.name,
      startTime: hoursAgo(5),
      completionTime: hoursAgo(4.9),
      notes: 'Invoice PDF optimization',
    },
    {
      deploymentId: 'DEP-2003',
      appName: 'order-processor',
      environment: 'Production',
      version: 'v3.2.0',
      branch: 'main',
      commitId: 'd90c4e12',
      status: 'Failed',
      targetServer: servers[0]._id,
      initiatedBy: admin._id,
      initiatedByName: admin.name,
      startTime: hoursAgo(8),
      completionTime: hoursAgo(7.85),
      notes: 'Simulated health check timeout triggered rollback',
    },
    {
      deploymentId: 'DEP-2004',
      appName: 'auth-service',
      environment: 'Production',
      version: 'v2.1.3',
      branch: 'hotfix/jwt-exp',
      commitId: '41be9a77',
      status: 'Successful',
      targetServer: servers[1]._id,
      initiatedBy: admin._id,
      initiatedByName: admin.name,
      startTime: hoursAgo(14),
      completionTime: hoursAgo(13.94),
      notes: 'Token rotation policy update',
    },
    {
      deploymentId: 'DEP-2005',
      appName: 'inventory-sync',
      environment: 'Testing',
      version: 'v1.5.4',
      branch: 'develop',
      commitId: 'c322f0a1',
      status: 'Successful',
      targetServer: servers[5]._id,
      initiatedBy: ruhulla._id,
      initiatedByName: ruhulla.name,
      startTime: hoursAgo(18),
      completionTime: hoursAgo(17.91),
    },
    {
      deploymentId: 'DEP-2006',
      appName: 'notification-worker',
      environment: 'Testing',
      version: 'v2.0.0-rc2',
      branch: 'feature/slack-hooks',
      commitId: 'f018ab45',
      status: 'Failed',
      targetServer: servers[6]._id,
      initiatedBy: teja._id,
      initiatedByName: teja.name,
      startTime: hoursAgo(22),
      completionTime: hoursAgo(21.88),
      notes: 'Disk quota exceeded on QA runner during artifact unpack',
    },
    {
      deploymentId: 'DEP-2007',
      appName: 'web-dashboard-ui',
      environment: 'Production',
      version: 'v4.1.2',
      branch: 'main',
      commitId: '95d7e2f8',
      status: 'Successful',
      targetServer: servers[4]._id,
      initiatedBy: admin._id,
      initiatedByName: admin.name,
      startTime: hoursAgo(28),
      completionTime: hoursAgo(27.95),
    },
    {
      deploymentId: 'DEP-2008',
      appName: 'analytics-pipeline',
      environment: 'Development',
      version: 'v0.14.0',
      branch: 'feature/otel-metrics',
      commitId: '1ab7c6d3',
      status: 'Successful',
      targetServer: servers[7]._id,
      initiatedBy: ruhulla._id,
      initiatedByName: ruhulla.name,
      startTime: hoursAgo(32),
      completionTime: hoursAgo(31.92),
    },
    {
      deploymentId: 'DEP-2009',
      appName: 'search-indexer',
      environment: 'Testing',
      version: 'v1.2.1',
      branch: 'develop',
      commitId: '56ec29ba',
      status: 'Successful',
      targetServer: servers[5]._id,
      initiatedBy: engineer._id,
      initiatedByName: engineer.name,
      startTime: hoursAgo(38),
      completionTime: hoursAgo(37.9),
    },
    {
      deploymentId: 'DEP-2010',
      appName: 'cache-warmer',
      environment: 'Production',
      version: 'v1.0.8',
      branch: 'main',
      commitId: '883d45fe',
      status: 'Successful',
      targetServer: servers[3]._id,
      initiatedBy: admin._id,
      initiatedByName: admin.name,
      startTime: hoursAgo(45),
      completionTime: hoursAgo(44.94),
    },
    {
      deploymentId: 'DEP-2011',
      appName: 'report-scheduler',
      environment: 'Development',
      version: 'v0.9.3',
      branch: 'feature/cron-jobs',
      commitId: '2c44fe90',
      status: 'Running',
      targetServer: servers[7]._id,
      initiatedBy: engineer._id,
      initiatedByName: engineer.name,
      startTime: hoursAgo(0.1),
      completionTime: null,
    },
    {
      deploymentId: 'DEP-2012',
      appName: 'user-profile-svc',
      environment: 'Testing',
      version: 'v1.8.0',
      branch: 'release/1.8',
      commitId: 'b712a40e',
      status: 'Pending',
      targetServer: servers[5]._id,
      initiatedBy: admin._id,
      initiatedByName: admin.name,
      startTime: new Date(),
      completionTime: null,
    },
  ];

  await Deployment.insertMany(
    deploymentDefs.map((d) => ({
      ...d,
      isSimulated: true,
      logs: [
        { step: 'QUEUED', message: `[SIMULATED] Queued ${d.appName} ${d.version} for ${d.environment}`, timestamp: d.startTime },
        ...(d.status !== 'Pending'
          ? [{ step: 'BUILD', message: `[SIMULATED] Built branch '${d.branch}' (${d.commitId})`, timestamp: d.startTime }]
          : []),
        ...(d.status === 'Successful'
          ? [{ step: 'HEALTH_CHECK', message: '[SIMULATED] Post-deployment health checks passed.', timestamp: d.completionTime }]
          : []),
        ...(d.status === 'Failed'
          ? [{ step: 'ROLLBACK', message: '[SIMULATED] Deployment failed; automatic rollback executed.', timestamp: d.completionTime }]
          : []),
      ],
    }))
  );

  console.log('[SEED] Creating 9 sample incidents...');
  await Incident.insertMany([
    {
      incidentId: 'INC-3001',
      title: 'High CPU Utilization on Production-01',
      description: 'Simulated monitoring detected CPU utilization at 93.4%, exceeding the critical threshold of 90%.',
      server: servers[0]._id,
      metricType: 'CPU',
      metricValue: 93.4,
      thresholdValue: 90,
      severity: 'Critical',
      status: 'Open',
      assignedTo: engineer._id,
      isAutoGenerated: true,
      createdAt: hoursAgo(0.4),
    },
    {
      incidentId: 'INC-3002',
      title: 'High Memory Utilization on DB-Primary-01',
      description: 'Simulated monitoring detected Memory utilization at 91.2%, exceeding the critical threshold of 90%.',
      server: servers[2]._id,
      metricType: 'Memory',
      metricValue: 91.2,
      thresholdValue: 90,
      severity: 'Critical',
      status: 'Investigating',
      assignedTo: admin._id,
      isAutoGenerated: true,
      createdAt: hoursAgo(1.2),
    },
    {
      incidentId: 'INC-3003',
      title: 'High Disk Utilization on QA-Runner-02',
      description: 'Simulated monitoring detected Disk utilization at 92.4%, exceeding the critical threshold of 90%.',
      server: servers[6]._id,
      metricType: 'Disk',
      metricValue: 92.4,
      thresholdValue: 90,
      severity: 'Critical',
      status: 'Open',
      assignedTo: ruhulla._id,
      isAutoGenerated: true,
      createdAt: hoursAgo(3),
    },
    {
      incidentId: 'INC-3004',
      title: 'Elevated Memory Pressure on Cache-Redis-01',
      description: 'Redis cache memory hit ratio dropped while memory usage remained above 75%.',
      server: servers[3]._id,
      metricType: 'Memory',
      metricValue: 77.8,
      thresholdValue: 75,
      severity: 'Medium',
      status: 'Investigating',
      assignedTo: teja._id,
      isAutoGenerated: false,
      createdBy: admin._id,
      createdAt: hoursAgo(6),
    },
    {
      incidentId: 'INC-3005',
      title: 'Rollback triggered for order-processor v3.2.0',
      description: 'Automated smoke tests timed out after rollout. Investigating upstream latency spike.',
      server: servers[0]._id,
      metricType: 'Manual',
      severity: 'High',
      status: 'Open',
      assignedTo: admin._id,
      isAutoGenerated: false,
      createdBy: admin._id,
      createdAt: hoursAgo(7.8),
    },
    {
      incidentId: 'INC-3006',
      title: 'Legacy worker node unreachable',
      description: 'Dev-Worker-Legacy is marked Offline pending scheduled decommissioning.',
      server: servers[8]._id,
      metricType: 'Availability',
      severity: 'Low',
      status: 'Investigating',
      assignedTo: engineer._id,
      isAutoGenerated: false,
      createdBy: engineer._id,
      createdAt: hoursAgo(12),
    },
    {
      incidentId: 'INC-3007',
      title: 'TLS certificate renewal warning',
      description: 'Edge gateway certificate expiring in 14 days. Renewal workflow completed.',
      server: servers[4]._id,
      metricType: 'Manual',
      severity: 'Medium',
      status: 'Resolved',
      assignedTo: admin._id,
      createdBy: admin._id,
      isAutoGenerated: false,
      resolutionNotes: 'Certificate auto-renewed and verified.',
      resolvedAt: hoursAgo(16),
      createdAt: hoursAgo(24),
    },
    {
      incidentId: 'INC-3008',
      title: 'Brief CPU spike during batch export',
      description: 'Nightly CSV export drove CPU to 91.8% for 4 minutes on Production-02.',
      server: servers[1]._id,
      metricType: 'CPU',
      metricValue: 91.8,
      thresholdValue: 90,
      severity: 'High',
      status: 'Resolved',
      assignedTo: engineer._id,
      isAutoGenerated: true,
      resolutionNotes: 'Export job rescheduled to off-peak window.',
      resolvedAt: hoursAgo(20),
      createdAt: hoursAgo(26),
    },
    {
      incidentId: 'INC-3009',
      title: 'Debug logging left enabled on Staging',
      description: 'Verbose debug logs temporarily increased disk I/O on Staging-App-01.',
      server: servers[5]._id,
      metricType: 'Manual',
      severity: 'Low',
      status: 'Resolved',
      assignedTo: engineer._id,
      createdBy: engineer._id,
      isAutoGenerated: false,
      resolutionNotes: 'Reset LOG_LEVEL to INFO and rotated old log files.',
      resolvedAt: hoursAgo(30),
      createdAt: hoursAgo(35),
    },
  ]);

  console.log('[SEED] Creating 24 centralized logs...');
  const logSamples = [
    { srv: servers[0], app: 'order-processor', level: 'ERROR', source: 'Monitoring', msg: 'CPU threshold exceeded (93.4% > 90%) on Production-01 [Simulated]', mins: 12 },
    { srv: servers[0], app: 'sentinel-monitor', level: 'ERROR', source: 'Incident', msg: '[AUTO-INCIDENT INC-3001] High CPU Utilization opened for Production-01 [Simulated]', mins: 11 },
    { srv: servers[2], app: 'postgres-primary', level: 'ERROR', source: 'Monitoring', msg: 'Memory utilization reached 91.2%; connection pool nearing high-water mark [Simulated]', mins: 25 },
    { srv: servers[6], app: 'qa-runner', level: 'ERROR', source: 'Monitoring', msg: 'Disk usage at 92.4% on /var/lib/docker [Simulated]', mins: 40 },
    { srv: servers[3], app: 'redis-cache', level: 'WARNING', source: 'Monitoring', msg: 'Memory usage elevated at 77.8%; eviction policy volatile-lru active [Simulated]', mins: 55 },
    { srv: servers[1], app: 'billing-service', level: 'INFO', source: 'Deployment', msg: 'Deployment DEP-2002 (billing-service v1.9.0) completed successfully [Simulated]', mins: 70 },
    { srv: servers[4], app: 'sentinel-api-gateway', level: 'INFO', source: 'Deployment', msg: 'Deployment DEP-2001 (v2.4.1) passed health check with 14ms p95 latency [Simulated]', mins: 85 },
    { srv: servers[0], app: 'order-processor', level: 'ERROR', source: 'Deployment', msg: 'Deployment DEP-2003 (v3.2.0) failed health probe; rolled back to v3.1.8 [Simulated]', mins: 120 },
    { srv: servers[5], app: 'inventory-sync', level: 'INFO', source: 'Application', msg: 'Synchronized 4,218 catalog records in 1.9 seconds [Simulated]', mins: 145 },
    { srv: servers[7], app: 'analytics-pipeline', level: 'DEBUG', source: 'Application', msg: 'Flushed 1,280 metric spans to simulated collector endpoint [Simulated]', mins: 165 },
    { srv: servers[4], app: 'edge-proxy', level: 'INFO', source: 'System', msg: 'TLS certificate verified for *.sentinel.internal (valid 89 days) [Simulated]', mins: 190 },
    { srv: servers[8], app: 'sentinel-monitor', level: 'WARNING', source: 'Monitoring', msg: 'Dev-Worker-Legacy heartbeat missed; server remains marked Offline [Simulated]', mins: 210 },
    { srv: servers[1], app: 'auth-service', level: 'INFO', source: 'Application', msg: 'JWT signing key check completed cleanly [Simulated]', mins: 240 },
    { srv: servers[2], app: 'postgres-primary', level: 'WARNING', source: 'Application', msg: 'Slow query detected: analytics_rollup took 1,420ms [Simulated]', mins: 270 },
    { srv: servers[6], app: 'notification-worker', level: 'ERROR', source: 'Deployment', msg: 'Artifact extraction failed on QA-Runner-02: insufficient disk space [Simulated]', mins: 300 },
    { srv: servers[5], app: 'search-indexer', level: 'INFO', source: 'Application', msg: 'Completed incremental index refresh (0 errors) [Simulated]', mins: 340 },
    { srv: servers[7], app: 'report-scheduler', level: 'DEBUG', source: 'Application', msg: 'Loaded 6 cron job definitions into memory queue [Simulated]', mins: 380 },
    { srv: servers[3], app: 'cache-warmer', level: 'INFO', source: 'Deployment', msg: 'Cache warmer v1.0.8 pre-populated 12,400 hot keys [Simulated]', mins: 420 },
    { srv: servers[1], app: 'billing-service', level: 'DEBUG', source: 'Application', msg: 'Webhook retry queue depth currently 0 [Simulated]', mins: 470 },
    { srv: servers[4], app: 'sentinel-api-gateway', level: 'WARNING', source: 'Application', msg: 'Rate limiter throttled 18 burst requests from simulated client pool [Simulated]', mins: 510 },
    { srv: servers[2], app: 'backup-agent', level: 'INFO', source: 'System', msg: 'Simulated nightly snapshot completed (size: 18.4 GB) [Simulated]', mins: 580 },
    { srv: servers[0], app: 'sentinel-incidents', level: 'INFO', source: 'Incident', msg: 'Incident INC-3008 marked Resolved by Manasa [Simulated]', mins: 640 },
    { srv: servers[5], app: 'sentinel-incidents', level: 'INFO', source: 'Incident', msg: 'Incident INC-3009 marked Resolved by Ruhulla [Simulated]', mins: 700 },
    { srv: null, app: 'sentinel-inventory', level: 'INFO', source: 'System', msg: 'Seeded 9 fictional servers and 96 historical metric points [Simulated]', mins: 720 },
  ];

  await Log.insertMany(
    logSamples.map((l) => ({
      timestamp: new Date(now - l.mins * 60 * 1000),
      server: l.srv ? l.srv._id : null,
      serverName: l.srv ? l.srv.name : 'Global',
      appName: l.app,
      level: l.level,
      source: l.source,
      message: l.msg,
      isSimulated: true,
    }))
  );

  console.log('');
  console.log('[SEED] Database seeded successfully!');
  console.log('--------------------------------------------------------');
  console.log(' Demo ADMIN    : admin@cloudops.local    / ' + adminPassword + ' (Surya)');
  console.log(' Demo ENGINEER : engineer@cloudops.local / ' + engineerPassword + ' (Manasa)');
  console.log(' Demo ENGINEER : ruhulla@cloudops.local  / ' + engineerPassword + ' (Ruhulla)');
  console.log(' Demo ENGINEER : teja@cloudops.local     / ' + engineerPassword + ' (Teja)');
  console.log('--------------------------------------------------------');
};

seedDatabase()
  .then(async () => {
    await mongoose.connection.close();
    process.exit(0);
  })
  .catch(async (err) => {
    console.error('[SEED] Failed:', err.message);
    await mongoose.connection.close();
    process.exit(1);
  });
