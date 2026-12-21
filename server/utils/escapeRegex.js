/**
 * Escapes regular expression special characters from user-supplied search strings.
 * Prevents SyntaxError crashes (e.g., searching "[prod") and wildcard abuse (e.g., "10.1.1.1").
 *
 * @param {string} input
 * @returns {string}
 */
const escapeRegex = (input) => {
  if (typeof input !== 'string') return '';
  return input.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

/**
 * Builds a safe case-insensitive RegExp from raw user input.
 *
 * @param {string} input
 * @returns {RegExp}
 */
const buildSafeSearchRegex = (input) => {
  return new RegExp(escapeRegex(String(input || '').trim()), 'i');
};

module.exports = {
  escapeRegex,
  buildSafeSearchRegex,
};
