'use strict';

/**
 * environmentCollector.js
 * Collects a SAFE, ALLOWLISTED subset of environment variables and other
 * process/runtime information. This module deliberately does NOT expose
 * the full process.env object, since environment variables can sometimes
 * contain API keys, tokens, or other secrets. Only non-sensitive,
 * informational variables are surfaced, and an additional pattern-based
 * filter provides defense in depth against accidental leakage.
 */

const os = require('os');
const logger = require('../utils/logger');
const { safeString, safeNumber } = require('../utils/validator');
const {
  SAFE_ENV_VAR_ALLOWLIST,
  SENSITIVE_KEY_PATTERNS,
} = require('../utils/constants');

/**
 * Determines whether an environment variable name matches any sensitive
 * pattern (key, secret, token, password, etc.) and should be redacted
 * even if present on the allowlist.
 */
function isSensitiveKey(key) {
  return SENSITIVE_KEY_PATTERNS.some((pattern) => pattern.test(key));
}

/**
 * Builds a safe, redacted snapshot of selected environment variables.
 */
function collectSafeEnvironmentVariables() {
  const result = {};

  SAFE_ENV_VAR_ALLOWLIST.forEach((key) => {
    if (isSensitiveKey(key)) {
      // Should never trigger given the curated allowlist, but kept as a
      // safety net in case the allowlist is edited carelessly in future.
      return;
    }

    const value = process.env[key];
    if (value !== undefined && value !== null && value !== '') {
      result[key] = String(value);
    }
  });

  return result;
}

/**
 * Collects runtime/process information that complements the environment
 * variable snapshot: Node version, PID, current working directory,
 * username, and process uptime.
 */
function collectEnvironmentInfo() {
  try {
    const safeEnvVars = collectSafeEnvironmentVariables();

    let username = 'Unknown';
    try {
      const userInfo = os.userInfo();
      username = safeString(userInfo.username, 'Unknown');
    } catch (err) {
      // os.userInfo() can throw on some systems (e.g. missing uid/gid
      // entries in restricted/containerized environments).
      logger.warn('os.userInfo() failed; falling back to env vars.', {
        error: err,
      });
      username = safeString(
        process.env.USER || process.env.USERNAME,
        'Unknown'
      );
    }

    return {
      nodeVersion: safeString(process.version, 'Unknown'),
      nodeVersionMajor: parseInt(process.version.replace(/^v/, ''), 10) || 0,
      v8Version: safeString(process.versions.v8, 'Unknown'),
      processId: safeNumber(process.pid, 0),
      parentProcessId: safeNumber(process.ppid, 0),
      currentWorkingDirectory: safeString(process.cwd(), 'Unknown'),
      username,
      processUptimeSeconds: safeNumber(process.uptime(), 0),
      execPath: safeString(process.execPath, 'Unknown'),
      safeEnvironmentVariables: safeEnvVars,
      safeEnvironmentVariableCount: Object.keys(safeEnvVars).length,
      totalEnvironmentVariableCount: Object.keys(process.env || {}).length,
    };
  } catch (err) {
    logger.error('Failed to collect environment information', { error: err });
    return {
      nodeVersion: 'Unknown',
      nodeVersionMajor: 0,
      v8Version: 'Unknown',
      processId: 0,
      parentProcessId: 0,
      currentWorkingDirectory: 'Unknown',
      username: 'Unknown',
      processUptimeSeconds: 0,
      execPath: 'Unknown',
      safeEnvironmentVariables: {},
      safeEnvironmentVariableCount: 0,
      totalEnvironmentVariableCount: 0,
      collectionError: err.message,
    };
  }
}

module.exports = {
  collectEnvironmentInfo,
  collectSafeEnvironmentVariables,
  isSensitiveKey,
};
