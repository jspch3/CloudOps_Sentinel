/**
 * Lightweight, zero-dependency in-memory rate limiter for auth endpoints.
 * Mitigates brute-force login and registration spam on a single Node instance.
 *
 * NOTE: For multi-replica production deployments, replace with a Redis-backed
 * rate limiter (e.g., express-rate-limit + rate-limit-redis).
 */
const createRateLimiter = ({
  windowMs = 15 * 60 * 1000,
  maxRequests = 25,
  message = 'Too many requests. Please wait before trying again.',
} = {}) => {
  const hits = new Map();

  // Periodically prune expired keys so memory stays bounded
  const cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of hits.entries()) {
      if (now >= entry.resetAt) hits.delete(key);
    }
  }, windowMs);

  if (typeof cleanupTimer.unref === 'function') {
    cleanupTimer.unref();
  }

  return (req, res, next) => {
    const key = req.ip || req.socket?.remoteAddress || 'unknown';
    const now = Date.now();
    const record = hits.get(key);

    if (!record || now >= record.resetAt) {
      hits.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }

    if (record.count >= maxRequests) {
      const retryAfterSec = Math.max(1, Math.ceil((record.resetAt - now) / 1000));
      res.set('Retry-After', String(retryAfterSec));
      return res.status(429).json({
        success: false,
        message,
        retryAfterSeconds: retryAfterSec,
      });
    }

    record.count += 1;
    return next();
  };
};

module.exports = { createRateLimiter };
