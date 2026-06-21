'use strict';

/**
 * cpuCollector.js
 * Collects CPU-related information using Node.js's built-in `os` module.
 * Handles platforms where CPU model/speed information may be partially
 * unavailable (e.g. some ARM/Linux configurations) without crashing.
 */

const os = require('os');
const logger = require('../utils/logger');
const { safeString, safeNumber, safeArray } = require('../utils/validator');

/**
 * Calculates average CPU load across all cores at the moment of sampling,
 * using the `times` data exposed by os.cpus(). This is an instantaneous
 * snapshot, not an interval-based average like top/htop would show, but
 * it is fully synchronous and safe for a one-shot report.
 */
function calculateAverageLoadPercent(cpus) {
  if (!Array.isArray(cpus) || cpus.length === 0) return 0;

  let totalIdle = 0;
  let totalTick = 0;

  cpus.forEach((cpu) => {
    const times = cpu.times || {};
    const idle = safeNumber(times.idle, 0);
    const user = safeNumber(times.user, 0);
    const nice = safeNumber(times.nice, 0);
    const sys = safeNumber(times.sys, 0);
    const irq = safeNumber(times.irq, 0);

    totalIdle += idle;
    totalTick += idle + user + nice + sys + irq;
  });

  if (totalTick === 0) return 0;
  const usage = 100 - (totalIdle / totalTick) * 100;
  return Math.min(100, Math.max(0, Number(usage.toFixed(2))));
}

/**
 * Collects CPU-related system information.
 * @returns {object} Structured CPU info, never throws.
 */
function collectCpuInfo() {
  try {
    const cpus = safeArray(os.cpus(), []);
    const coreCount = cpus.length;

    let model = 'Unknown CPU Model';
    let speedMhz = 0;

    if (coreCount > 0) {
      model = safeString(cpus[0].model, 'Unknown CPU Model');
      speedMhz = safeNumber(cpus[0].speed, 0);
    } else {
      logger.warn('os.cpus() returned no entries; CPU model/speed unavailable.');
    }

    const loadAverage = (() => {
      try {
        // os.loadavg() only returns meaningful (non [0,0,0]) data on POSIX
        // systems. On Windows it always returns [0, 0, 0].
        const avg = os.loadavg();
        return Array.isArray(avg) ? avg.map((n) => Number(n.toFixed(2))) : [0, 0, 0];
      } catch (err) {
        logger.warn('os.loadavg() unavailable on this platform.', { error: err });
        return [0, 0, 0];
      }
    })();

    return {
      architecture: safeString(os.arch(), 'Unknown'),
      model,
      coreCount,
      speedMhz,
      speedGhz: speedMhz > 0 ? Number((speedMhz / 1000).toFixed(2)) : 0,
      estimatedCurrentLoadPercent: calculateAverageLoadPercent(cpus),
      loadAverage1_5_15min: loadAverage,
      isMultiCore: coreCount > 1,
    };
  } catch (err) {
    logger.error('Failed to collect CPU information', { error: err });
    return {
      architecture: 'Unknown',
      model: 'Unknown CPU Model',
      coreCount: 0,
      speedMhz: 0,
      speedGhz: 0,
      estimatedCurrentLoadPercent: 0,
      loadAverage1_5_15min: [0, 0, 0],
      isMultiCore: false,
      collectionError: err.message,
    };
  }
}

module.exports = { collectCpuInfo, calculateAverageLoadPercent };
