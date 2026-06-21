'use strict';

/**
 * logger.js
 * Lightweight, dependency-free logger used throughout the application.
 * Provides leveled console logging plus optional persistent file logging
 * for errors and warnings, so failures during a run can be reviewed later.
 */

const fs = require('fs');
const path = require('path');
const { COLORS, OUTPUT_DIR, LOG_FILE_NAME } = require('./constants');

const LOG_LEVELS = {
  INFO: 'INFO',
  WARN: 'WARN',
  ERROR: 'ERROR',
  SUCCESS: 'SUCCESS',
  DEBUG: 'DEBUG',
};

function timestamp() {
  return new Date().toISOString();
}

function colorForLevel(level) {
  switch (level) {
    case LOG_LEVELS.ERROR:
      return COLORS.BRIGHT_RED;
    case LOG_LEVELS.WARN:
      return COLORS.BRIGHT_YELLOW;
    case LOG_LEVELS.SUCCESS:
      return COLORS.BRIGHT_GREEN;
    case LOG_LEVELS.DEBUG:
      return COLORS.DIM;
    default:
      return COLORS.BRIGHT_CYAN;
  }
}

/**
 * Ensures the output directory used for log persistence exists.
 * Fails silently (returns false) if it cannot be created, since logging
 * problems should never crash the main application.
 */
function ensureOutputDir() {
  try {
    const dir = path.join(process.cwd(), OUTPUT_DIR);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    return true;
  } catch (err) {
    // Intentionally not using logger here to avoid infinite recursion.
    console.error('Logger failed to create output directory:', err.message);
    return false;
  }
}

/**
 * Appends a single log line to the persistent log file.
 * Only used for WARN and ERROR by default to avoid bloating disk usage,
 * but can be called for any level if desired.
 */
function persistToFile(level, message) {
  try {
    if (!ensureOutputDir()) return;
    const logPath = path.join(process.cwd(), OUTPUT_DIR, LOG_FILE_NAME);
    const line = `[${timestamp()}] [${level}] ${message}\n`;
    fs.appendFileSync(logPath, line, 'utf8');
  } catch (err) {
    console.error('Logger failed to write to log file:', err.message);
  }
}

function log(level, message, options = {}) {
  const { persist = false, error = null } = options;
  const color = colorForLevel(level);
  const prefix = `${color}${COLORS.BOLD}[${level}]${COLORS.RESET}`;
  const time = `${COLORS.DIM}${timestamp()}${COLORS.RESET}`;

  console.log(`${prefix} ${time} ${message}`);

  if (error && error.stack) {
    console.log(`${COLORS.DIM}${error.stack}${COLORS.RESET}`);
  }

  if (persist || level === LOG_LEVELS.ERROR || level === LOG_LEVELS.WARN) {
    const fileMessage = error ? `${message} | ${error.message}` : message;
    persistToFile(level, fileMessage);
  }
}

const logger = {
  info: (message, options) => log(LOG_LEVELS.INFO, message, options),
  warn: (message, options) => log(LOG_LEVELS.WARN, message, options),
  error: (message, options) => log(LOG_LEVELS.ERROR, message, options),
  success: (message, options) => log(LOG_LEVELS.SUCCESS, message, options),
  debug: (message, options) => {
    if (process.env.DEBUG) {
      log(LOG_LEVELS.DEBUG, message, options);
    }
  },
};

module.exports = logger;
