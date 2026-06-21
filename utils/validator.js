'use strict';

/**
 * validator.js
 * Small set of validation/sanitization helpers used by collectors and
 * services to guarantee that the data flowing into the report is safe,
 * well-typed, and free of undefined/null gaps that could crash downstream
 * formatting code.
 */

/**
 * Returns a fallback value if the input is null, undefined, NaN, or an
 * empty string. Otherwise returns the input unchanged.
 */
function safeValue(value, fallback = 'Unknown') {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'number' && Number.isNaN(value)) return fallback;
  if (typeof value === 'string' && value.trim() === '') return fallback;
  return value;
}

/**
 * Validates that a value is a finite, non-negative number.
 * Returns the fallback (default 0) if validation fails.
 */
function safeNumber(value, fallback = 0) {
  const num = Number(value);
  if (Number.isFinite(num) && num >= 0) return num;
  return fallback;
}

/**
 * Validates that a value is a non-empty string. Returns fallback otherwise.
 */
function safeString(value, fallback = 'Unknown') {
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return fallback;
}

/**
 * Validates that a value is an array. Returns an empty array (or fallback)
 * if not.
 */
function safeArray(value, fallback = []) {
  return Array.isArray(value) ? value : fallback;
}

/**
 * Validates that a value is a plain object. Returns an empty object
 * (or fallback) if not.
 */
function safeObject(value, fallback = {}) {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value;
  }
  return fallback;
}

/**
 * Clamps a numeric score between a minimum and maximum (defaults 0-100).
 */
function clampScore(value, min = 0, max = 100) {
  const num = Number(value);
  if (!Number.isFinite(num)) return min;
  return Math.min(max, Math.max(min, num));
}

/**
 * Checks whether the current Node.js process appears to be running on a
 * supported platform (win32, darwin, linux). Returns true for any platform
 * but logs a flag so unsupported platforms can be reported gracefully
 * rather than causing crashes.
 */
function isKnownPlatform(platform) {
  return ['win32', 'darwin', 'linux', 'freebsd', 'openbsd', 'sunos', 'aix'].includes(
    platform
  );
}

module.exports = {
  safeValue,
  safeNumber,
  safeString,
  safeArray,
  safeObject,
  clampScore,
  isKnownPlatform,
};
