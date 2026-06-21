'use strict';

/**
 * memoryCollector.js
 * Collects system and process memory information using Node.js's built-in
 * `os` and `process` modules.
 */

const os = require('os');
const logger = require('../utils/logger');
const { safeNumber } = require('../utils/validator');
const { bytesToGB, bytesToMB } = require('../utils/formatter');

/**
 * Collects memory-related system information.
 * @returns {object} Structured memory info, never throws.
 */
function collectMemoryInfo() {
  try {
    const totalBytes = safeNumber(os.totalmem(), 0);
    const freeBytes = safeNumber(os.freemem(), 0);
    const usedBytes = Math.max(0, totalBytes - freeBytes);

    const usagePercent =
      totalBytes > 0 ? Number(((usedBytes / totalBytes) * 100).toFixed(2)) : 0;
    const freePercent =
      totalBytes > 0 ? Number(((freeBytes / totalBytes) * 100).toFixed(2)) : 0;

    let processMemory = {
      rssBytes: 0,
      rssReadable: '0.00 MB',
      heapTotalBytes: 0,
      heapTotalReadable: '0.00 MB',
      heapUsedBytes: 0,
      heapUsedReadable: '0.00 MB',
      externalBytes: 0,
      externalReadable: '0.00 MB',
    };

    try {
      const mem = process.memoryUsage();
      processMemory = {
        rssBytes: safeNumber(mem.rss, 0),
        rssReadable: bytesToMB(mem.rss),
        heapTotalBytes: safeNumber(mem.heapTotal, 0),
        heapTotalReadable: bytesToMB(mem.heapTotal),
        heapUsedBytes: safeNumber(mem.heapUsed, 0),
        heapUsedReadable: bytesToMB(mem.heapUsed),
        externalBytes: safeNumber(mem.external, 0),
        externalReadable: bytesToMB(mem.external),
      };
    } catch (err) {
      logger.warn('process.memoryUsage() failed; using zeroed defaults.', {
        error: err,
      });
    }

    return {
      totalBytes,
      totalReadable: bytesToGB(totalBytes),
      freeBytes,
      freeReadable: bytesToGB(freeBytes),
      usedBytes,
      usedReadable: bytesToGB(usedBytes),
      usagePercent,
      freePercent,
      process: processMemory,
    };
  } catch (err) {
    logger.error('Failed to collect memory information', { error: err });
    return {
      totalBytes: 0,
      totalReadable: '0.00 GB',
      freeBytes: 0,
      freeReadable: '0.00 GB',
      usedBytes: 0,
      usedReadable: '0.00 GB',
      usagePercent: 0,
      freePercent: 0,
      process: {
        rssBytes: 0,
        rssReadable: '0.00 MB',
        heapTotalBytes: 0,
        heapTotalReadable: '0.00 MB',
        heapUsedBytes: 0,
        heapUsedReadable: '0.00 MB',
        externalBytes: 0,
        externalReadable: '0.00 MB',
      },
      collectionError: err.message,
    };
  }
}

module.exports = { collectMemoryInfo };
