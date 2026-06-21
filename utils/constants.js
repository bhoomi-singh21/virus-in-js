'use strict';

/**
 * constants.js
 * Centralized constants used across the System Intelligence Reporter Pro application.
 * Keeping these values in one place avoids magic numbers/strings scattered through
 * the codebase and makes the application easier to tune and maintain.
 */

const APP_NAME = 'System Intelligence Reporter Pro';
const APP_VERSION = '1.0.0';
const APP_AUTHOR = 'Hackathon Team';

// Bytes-to-Gigabytes conversion factor
const BYTES_IN_GB = 1024 * 1024 * 1024;
const BYTES_IN_MB = 1024 * 1024;

// Health score weights (must sum to 100 across the four categories)
const HEALTH_WEIGHTS = {
  MEMORY_FREE_THRESHOLD_PERCENT: 70, // % free memory considered healthy
  MEMORY_SCORE: 40,
  CPU_CORE_THRESHOLD: 4, // minimum cores considered healthy
  CPU_SCORE: 30,
  NODE_VERSION_THRESHOLD_MAJOR: 16, // Node major version considered "modern"
  NODE_VERSION_SCORE: 20,
  UPTIME_STABLE_THRESHOLD_SECONDS: 300, // 5 minutes uptime considered "stable"
  UPTIME_SCORE: 10,
};

// Health status thresholds (inclusive lower bound)
const HEALTH_STATUS_THRESHOLDS = [
  { min: 90, label: 'Excellent' },
  { min: 70, label: 'Good' },
  { min: 50, label: 'Average' },
  { min: 0, label: 'Needs Attention' },
];

// Environment variables considered "safe" to display.
// We intentionally avoid anything that could contain secrets, tokens,
// credentials, API keys, or other sensitive data.
const SAFE_ENV_VAR_ALLOWLIST = [
  'NODE_ENV',
  'PATH',
  'LANG',
  'LANGUAGE',
  'SHELL',
  'TERM',
  'HOME',
  'USERPROFILE',
  'USER',
  'USERNAME',
  'HOSTNAME',
  'COMPUTERNAME',
  'OS',
  'PWD',
  'TZ',
  'TMPDIR',
  'TEMP',
  'TMP',
  'EDITOR',
  'PROCESSOR_ARCHITECTURE',
  'NUMBER_OF_PROCESSORS',
];

// Patterns that, if found in an environment variable's NAME, cause it to be
// redacted even if it slipped into an allowlist by mistake. Defense in depth.
const SENSITIVE_KEY_PATTERNS = [
  /key/i,
  /secret/i,
  /token/i,
  /password/i,
  /pass/i,
  /auth/i,
  /credential/i,
  /private/i,
  /access/i,
  /session/i,
];

// ANSI color codes for terminal output (no external dependency required)
const COLORS = {
  RESET: '\x1b[0m',
  BOLD: '\x1b[1m',
  DIM: '\x1b[2m',
  UNDERLINE: '\x1b[4m',

  BLACK: '\x1b[30m',
  RED: '\x1b[31m',
  GREEN: '\x1b[32m',
  YELLOW: '\x1b[33m',
  BLUE: '\x1b[34m',
  MAGENTA: '\x1b[35m',
  CYAN: '\x1b[36m',
  WHITE: '\x1b[37m',

  BG_BLACK: '\x1b[40m',
  BG_BLUE: '\x1b[44m',
  BG_CYAN: '\x1b[46m',

  BRIGHT_GREEN: '\x1b[92m',
  BRIGHT_YELLOW: '\x1b[93m',
  BRIGHT_RED: '\x1b[91m',
  BRIGHT_CYAN: '\x1b[96m',
  BRIGHT_MAGENTA: '\x1b[95m',
  BRIGHT_WHITE: '\x1b[97m',
};

const SECTION_DIVIDER = '-'.repeat(51);
const MAIN_DIVIDER = '='.repeat(51);

const OUTPUT_DIR = 'output';
const OUTPUT_FILE_NAME = 'report.json';
const LOG_FILE_NAME = 'app.log';

module.exports = {
  APP_NAME,
  APP_VERSION,
  APP_AUTHOR,
  BYTES_IN_GB,
  BYTES_IN_MB,
  HEALTH_WEIGHTS,
  HEALTH_STATUS_THRESHOLDS,
  SAFE_ENV_VAR_ALLOWLIST,
  SENSITIVE_KEY_PATTERNS,
  COLORS,
  SECTION_DIVIDER,
  MAIN_DIVIDER,
  OUTPUT_DIR,
  OUTPUT_FILE_NAME,
  LOG_FILE_NAME,
};
