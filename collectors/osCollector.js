'use strict';

/**
 * osCollector.js
 * Collects operating-system-level information using Node.js's built-in
 * `os` module. All data returned here comes from publicly accessible
 * system APIs and contains no sensitive information.
 */

const os = require('os');
const logger = require('../utils/logger');
const { safeString, isKnownPlatform } = require('../utils/validator');

/**
 * Maps Node's os.platform() value to a friendlier display name.
 */
function getFriendlyPlatformName(platform) {
  const map = {
    win32: 'Windows',
    darwin: 'macOS',
    linux: 'Linux',
    freebsd: 'FreeBSD',
    openbsd: 'OpenBSD',
    sunos: 'SunOS',
    aix: 'AIX',
  };
  return map[platform] || `Unsupported/Unknown (${platform})`;
}

/**
 * Attempts to derive an OS "version" label. os.release() returns the
 * kernel/build version string (varies a lot by platform), while
 * os.version() (Node 13.11+) often gives a more descriptive string.
 */
function getOsVersionLabel() {
  try {
    if (typeof os.version === 'function') {
      const v = os.version();
      if (v && v.trim().length > 0) return v.trim();
    }
  } catch (err) {
    logger.warn('os.version() unavailable, falling back to os.release()', {
      error: err,
    });
  }
  return os.release();
}

/**
 * Collects OS-related system information.
 * @returns {object} Structured OS info, never throws.
 */
function collectOsInfo() {
  try {
    const platform = os.platform();
    const friendlyName = getFriendlyPlatformName(platform);
    const supported = isKnownPlatform(platform);

    if (!supported) {
      logger.warn(`Running on an unrecognized platform: ${platform}`);
    }

    return {
      hostname: safeString(os.hostname(), 'Unknown Host'),
      platform: safeString(platform, 'Unknown'),
      operatingSystemName: friendlyName,
      operatingSystemVersion: safeString(getOsVersionLabel(), 'Unknown'),
      kernelRelease: safeString(os.release(), 'Unknown'),
      osType: safeString(os.type(), 'Unknown'),
      isPlatformSupported: supported,
      homeDirectory: safeString(os.homedir(), 'Unknown'),
      tempDirectory: safeString(os.tmpdir(), 'Unknown'),
      endianness: safeString(os.endianness(), 'Unknown'),
      uptimeSeconds: Number.isFinite(os.uptime()) ? os.uptime() : 0,
    };
  } catch (err) {
    logger.error('Failed to collect OS information', { error: err });
    return {
      hostname: 'Unknown Host',
      platform: 'Unknown',
      operatingSystemName: 'Unknown',
      operatingSystemVersion: 'Unknown',
      kernelRelease: 'Unknown',
      osType: 'Unknown',
      isPlatformSupported: false,
      homeDirectory: 'Unknown',
      tempDirectory: 'Unknown',
      endianness: 'Unknown',
      uptimeSeconds: 0,
      collectionError: err.message,
    };
  }
}

module.exports = { collectOsInfo, getFriendlyPlatformName };
