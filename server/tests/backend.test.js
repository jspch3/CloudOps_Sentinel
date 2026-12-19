const test = require('node:test');
const assert = require('node:assert/strict');

const {
  clamp,
  generateSimulatedMetrics,
  evaluateServerStatus,
  detectCriticalBreaches,
} = require('../utils/generateMetrics');
const { generateEntityId, generateCommitHash } = require('../utils/idGenerator');
const { authorize } = require('../middleware/roleMiddleware');
const { AppError, errorHandler } = require('../middleware/errorMiddleware');

test('clamp keeps values within specified bounds and rounds to 1 decimal', () => {
  assert.equal(clamp(120, 0, 100), 100);
  assert.equal(clamp(-5.4, 0, 100), 0);
  assert.equal(clamp(45.678, 0, 100), 45.7);
});

test('evaluateServerStatus applies configured CPU, Memory, and Disk thresholds', () => {
  assert.equal(
    evaluateServerStatus({ cpuUtilization: 40, memoryUtilization: 50, diskUtilization: 30 }),
    'Healthy'
  );
  assert.equal(
    evaluateServerStatus({ cpuUtilization: 75, memoryUtilization: 50, diskUtilization: 30 }),
    'Healthy'
  );
  assert.equal(
    evaluateServerStatus({ cpuUtilization: 76, memoryUtilization: 50, diskUtilization: 30 }),
    'Warning'
  );
  assert.equal(
    evaluateServerStatus({ cpuUtilization: 90, memoryUtilization: 50, diskUtilization: 30 }),
    'Warning'
  );
  assert.equal(
    evaluateServerStatus({ cpuUtilization: 91, memoryUtilization: 50, diskUtilization: 30 }),
    'Critical'
  );
  assert.equal(
    evaluateServerStatus({ cpuUtilization: 30, memoryUtilization: 95, diskUtilization: 30 }),
    'Critical'
  );
  assert.equal(
    evaluateServerStatus({ cpuUtilization: 30, memoryUtilization: 30, diskUtilization: 92 }),
    'Critical'
  );
  assert.equal(
    evaluateServerStatus({
      cpuUtilization: 99,
      memoryUtilization: 99,
      diskUtilization: 99,
      isOffline: true,
    }),
    'Offline'
  );
});

test('detectCriticalBreaches identifies every metric above critical threshold', () => {
  const none = detectCriticalBreaches({
    cpuUtilization: 60,
    memoryUtilization: 70,
    diskUtilization: 75,
  });
  assert.equal(none.length, 0);

  const multiple = detectCriticalBreaches({
    cpuUtilization: 94.2,
    memoryUtilization: 91.5,
    diskUtilization: 85.0,
  });
  assert.equal(multiple.length, 2);
  assert.deepEqual(
    multiple.map((b) => b.metricType),
    ['CPU', 'Memory']
  );
  assert.equal(multiple[0].severity, 'Critical');
});

test('generateSimulatedMetrics returns bounded values marked as simulated', () => {
  const snapshot = generateSimulatedMetrics(
    { cpuUtilization: 50, memoryUtilization: 60, diskUtilization: 45 },
    'Production'
  );
  assert.equal(snapshot.isSimulated, true);
  assert.ok(snapshot.cpuUtilization >= 0 && snapshot.cpuUtilization <= 100);
  assert.ok(snapshot.memoryUtilization >= 0 && snapshot.memoryUtilization <= 100);
  assert.ok(snapshot.diskUtilization >= 0 && snapshot.diskUtilization <= 100);
  assert.ok(snapshot.networkInMbps >= 0);
  assert.ok(snapshot.networkOutMbps >= 0);
});

test('idGenerator produces prefixed uppercase IDs and hex commit hashes', () => {
  const srvId = generateEntityId('SRV');
  assert.match(srvId, /^SRV-[A-Z0-9]{8}$/);
  const commit = generateCommitHash();
  assert.match(commit, /^[a-f0-9]{8}$/);
});

test('authorize middleware enforces authentication and RBAC roles', () => {
  const adminOnly = authorize('ADMIN');
  let nextCalled = false;
  let statusCode = null;
  let body = null;

  const mockRes = {
    status(code) {
      statusCode = code;
      return {
        json(payload) {
          body = payload;
        },
      };
    },
  };

  // Unauthenticated
  adminOnly({}, mockRes, () => {
    nextCalled = true;
  });
  assert.equal(statusCode, 401);
  assert.equal(nextCalled, false);

  // Wrong role
  statusCode = null;
  adminOnly({ user: { role: 'ENGINEER' } }, mockRes, () => {
    nextCalled = true;
  });
  assert.equal(statusCode, 403);
  assert.equal(body.success, false);
  assert.equal(nextCalled, false);

  // Authorized role
  statusCode = null;
  adminOnly({ user: { role: 'ADMIN' } }, mockRes, () => {
    nextCalled = true;
  });
  assert.equal(nextCalled, true);
});

test('errorHandler maps CastError, duplicate key, and AppError properly', () => {
  const invoke = (err) => {
    let statusCode = null;
    let payload = null;
    errorHandler(
      err,
      {},
      {
        status(code) {
          statusCode = code;
          return {
            json(jsonBody) {
              payload = jsonBody;
            },
          };
        },
      },
      () => {}
    );
    return { statusCode, payload };
  };

  const castRes = invoke({ name: 'CastError', path: '_id' });
  assert.equal(castRes.statusCode, 400);
  assert.match(castRes.payload.message, /Invalid identifier/);

  const dupRes = invoke({ code: 11000, keyValue: { email: 'a@b.com' } });
  assert.equal(dupRes.statusCode, 409);
  assert.match(dupRes.payload.message, /already exists/);

  const appRes = invoke(new AppError('Resource missing', 404));
  assert.equal(appRes.statusCode, 404);
  assert.equal(appRes.payload.message, 'Resource missing');
});
