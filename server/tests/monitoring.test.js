const test = require('node:test');
const assert = require('node:assert/strict');

const { escapeRegex, buildSafeSearchRegex } = require('../utils/escapeRegex');
const {
  estimateServerMonthlyCost,
  calculateFleetCostSummary,
  inferInstanceType,
} = require('../utils/costCalculator');
const { createRateLimiter } = require('../middleware/rateLimitMiddleware');

test('escapeRegex neutralizes regex metacharacters in search input', () => {
  assert.equal(escapeRegex('10.14.1.11'), '10\\.14\\.1\\.11');
  assert.equal(escapeRegex('[prod]+(01)*?'), '\\[prod\\]\\+\\(01\\)\\*\\?');

  const safeIpRegex = buildSafeSearchRegex('10.14.1.11');
  assert.equal(safeIpRegex.test('10.14.1.11'), true);
  assert.equal(safeIpRegex.test('10X14X1X11'), false);

  // Should never throw on malformed brackets
  const bracketRegex = buildSafeSearchRegex('[prod');
  assert.equal(bracketRegex.test('[prod-api-01'), true);
});

test('costCalculator computes monthly cost by tier, region, and offline state', () => {
  assert.equal(inferInstanceType('Production'), 't3.large');
  assert.equal(inferInstanceType('Testing'), 't3.medium');
  assert.equal(inferInstanceType('Development'), 't3.small');

  const onlineCost = estimateServerMonthlyCost({
    instanceType: 't3.medium',
    region: 'us-east-1',
    status: 'Healthy',
  });
  const offlineCost = estimateServerMonthlyCost({
    instanceType: 't3.medium',
    region: 'us-east-1',
    status: 'Offline',
  });

  assert.ok(onlineCost > 0);
  assert.equal(offlineCost, Math.round(onlineCost * 0.1 * 100) / 100);
});

test('calculateFleetCostSummary aggregates spend and flags savings opportunities', () => {
  const summary = calculateFleetCostSummary([
    {
      serverId: 'SRV-1',
      name: 'Idle-Prod',
      environment: 'Production',
      region: 'us-east-1',
      instanceType: 't3.large',
      cpuUtilization: 12,
      memoryUtilization: 25,
      status: 'Healthy',
    },
    {
      serverId: 'SRV-2',
      name: 'Offline-Dev',
      environment: 'Development',
      region: 'eu-west-1',
      instanceType: 't3.small',
      cpuUtilization: 0,
      memoryUtilization: 0,
      status: 'Offline',
    },
  ]);

  assert.equal(summary.currency, 'USD');
  assert.equal(summary.isSimulated, true);
  assert.ok(summary.totalMonthlyCost > 0);
  assert.equal(summary.projectedAnnualCost, Math.round(summary.totalMonthlyCost * 12 * 100) / 100);
  assert.equal(summary.recommendations.length, 2);
  assert.ok(summary.potentialMonthlySavings > 0);
});

test('createRateLimiter blocks requests after maxRequests with HTTP 429', () => {
  const limiter = createRateLimiter({ windowMs: 60000, maxRequests: 2 });
  const req = { ip: '127.0.0.1' };
  let blockedStatus = null;
  let retryHeader = null;
  let nextCount = 0;

  const makeRes = () => ({
    set(key, val) {
      if (key === 'Retry-After') retryHeader = val;
    },
    status(code) {
      blockedStatus = code;
      return { json() {} };
    },
  });

  limiter(req, makeRes(), () => {
    nextCount += 1;
  });
  limiter(req, makeRes(), () => {
    nextCount += 1;
  });
  limiter(req, makeRes(), () => {
    nextCount += 1;
  });

  assert.equal(nextCount, 2);
  assert.equal(blockedStatus, 429);
  assert.ok(Number(retryHeader) >= 1);
});

test('calculateFleetCostSummary does not flag servers with missing utilization as underutilized', () => {
  const summary = calculateFleetCostSummary([
    {
      serverId: 'SRV-MISSING-METRICS',
      name: 'No-Metrics-Node',
      environment: 'Production',
      region: 'us-east-1',
      instanceType: 't3.large',
      // cpuUtilization and memoryUtilization deliberately omitted
      status: 'Healthy',
    },
  ]);

  const underutilizedRecs = summary.recommendations.filter((r) =>
    r.reason.includes('Low simulated utilization')
  );
  assert.equal(underutilizedRecs.length, 0);
});
