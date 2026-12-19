const crypto = require('crypto');

/**
 * Generates readable, unique human-friendly IDs like SRV-4821, DEP-9032, INC-1489.
 * Uses a timestamp slice + random bytes so collisions are practically eliminated
 * without requiring an extra counter collection in MongoDB.
 */
const generateEntityId = (prefix) => {
  const timePart = Date.now().toString(36).slice(-4).toUpperCase();
  const randPart = crypto.randomBytes(2).toString('hex').toUpperCase();
  return `${prefix}-${timePart}${randPart}`;
};

const generateCommitHash = () => {
  return crypto.randomBytes(4).toString('hex');
};

module.exports = {
  generateEntityId,
  generateCommitHash,
};
