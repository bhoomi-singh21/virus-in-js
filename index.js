#!/usr/bin/env node
'use strict';

/**
 * index.js
 * Entry point for System Intelligence Reporter Pro.
 *
 * Orchestrates the full pipeline:
 *   1. Collect data from each collector module (OS, CPU, Memory, Network,
 *      Environment), each isolated with its own try/catch so a single
 *      collector failure never crashes the whole application.
 *   2. Run the health analyzer against the collected data.
 *   3. Build a unified report object.
 *   4. Render the colored console dashboard.
 *   5. Persist a JSON export to output/report.json.
 *
 * This file deliberately contains no data-collection logic itself — it
 * only wires together the collectors/services/utils modules, keeping
 * responsibilities cleanly separated (single-responsibility principle).
 */

const logger = require('./utils/logger');
const { collectOsInfo } = require('./collectors/osCollector');
const { collectCpuInfo } = require('./collectors/cpuCollector');
const { collectMemoryInfo } = require('./collectors/memoryCollector');
const { collectNetworkInfo } = require('./collectors/networkCollector');
const { collectEnvironmentInfo } = require('./collectors/environmentCollector');
const { analyzeHealth } = require('./services/healthAnalyzer');
const {
  buildReport,
  writeJsonReport,
  renderDashboard,
} = require('./services/reportGenerator');

/**
 * Runs a collector function safely, logging and returning a fallback
 * object if the collector throws unexpectedly (defense in depth on top
 * of each collector's own internal try/catch).
 */
function runCollectorSafely(name, collectorFn, fallback) {
  try {
    return collectorFn();
  } catch (err) {
    logger.error(`Unexpected failure in collector: ${name}`, { error: err });
    return fallback;
  }
}

/**
 * Main application entry point.
 */
function main() {
  const startTime = Date.now();
  logger.info('Starting System Intelligence Reporter Pro...');

  const osInfo = runCollectorSafely('osCollector', collectOsInfo, {
    hostname: 'Unknown',
    platform: 'Unknown',
    operatingSystemName: 'Unknown',
    operatingSystemVersion: 'Unknown',
    uptimeSeconds: 0,
  });

  const cpuInfo = runCollectorSafely('cpuCollector', collectCpuInfo, {
    architecture: 'Unknown',
    model: 'Unknown',
    coreCount: 0,
    speedMhz: 0,
    estimatedCurrentLoadPercent: 0,
  });

  const memoryInfo = runCollectorSafely('memoryCollector', collectMemoryInfo, {
    totalBytes: 0,
    freeBytes: 0,
    usagePercent: 0,
    freePercent: 0,
    process: {},
  });

  const networkInfo = runCollectorSafely('networkCollector', collectNetworkInfo, {
    totalInterfaceCount: 0,
    activeInterfaceCount: 0,
    interfaces: [],
    hasNetworkConnectivity: false,
  });

  const environmentInfo = runCollectorSafely(
    'environmentCollector',
    collectEnvironmentInfo,
    {
      nodeVersion: process.version || 'Unknown',
      nodeVersionMajor: 0,
      processId: process.pid || 0,
      currentWorkingDirectory: 'Unknown',
      username: 'Unknown',
      safeEnvironmentVariables: {},
      safeEnvironmentVariableCount: 0,
      totalEnvironmentVariableCount: 0,
    }
  );

  logger.success('All collectors completed.');

  const healthResult = analyzeHealth({
    osInfo,
    cpuInfo,
    memoryInfo,
    environmentInfo,
  });

  logger.info(`Health score computed: ${healthResult.score}/100 (${healthResult.status})`);

  const report = buildReport({
    osInfo,
    cpuInfo,
    memoryInfo,
    networkInfo,
    environmentInfo,
    healthResult,
    startTime,
  });

  // Render the dashboard to the console.
  console.log(renderDashboard(report));

  // Persist the JSON export.
  const writeSuccess = writeJsonReport(report);
  if (!writeSuccess) {
    logger.warn('Continuing despite JSON export failure. Console output above is still valid.');
  }

  logger.info(`Total execution time: ${Date.now() - startTime}ms`);
}

// Top-level safety net: even if something truly unexpected happens above,
// the application should report the error gracefully rather than dumping
// an unhandled stack trace with a non-zero exit code surprise.
try {
  main();
} catch (err) {
  logger.error('A fatal error occurred while generating the system report.', {
    error: err,
  });
  process.exitCode = 1;
}
