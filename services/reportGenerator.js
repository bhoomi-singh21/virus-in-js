'use strict';

/**
 * reportGenerator.js
 * Orchestrates the final report object (combining all collector outputs
 * and the health analysis), renders the console dashboard UI, and
 * persists a JSON export to disk.
 */

const fs = require('fs');
const path = require('path');
const logger = require('../utils/logger');
const {
  COLORS,
  SECTION_DIVIDER,
  MAIN_DIVIDER,
  OUTPUT_DIR,
  OUTPUT_FILE_NAME,
  APP_NAME,
  APP_VERSION,
} = require('../utils/constants');
const {
  formatTimestamp,
  colorize,
  colorizeHealthStatus,
  renderRow,
  renderSectionHeader,
  renderMainDivider,
  renderProgressBar,
  formatUptime,
} = require('../utils/formatter');

/**
 * Builds the ASCII banner displayed at the start of the dashboard.
 */
function renderBanner() {
  const banner = `
${colorize('   _____           __                  ____      __       __ ', COLORS.BRIGHT_CYAN)}
${colorize('  / ___/__  _______/ /____  ____ ___   /  _/___  / /____  / /', COLORS.BRIGHT_CYAN)}
${colorize('  \\__ \\/ / / / ___/ __/ _ \\/ __ \`__ \\  / // __ \\/ __/ __ \\/ / ', COLORS.BRIGHT_CYAN)}
${colorize(' ___/ / /_/ / /__/ /_/  __/ / / / / /_/ // / / / /_/ /_/ /_/  ', COLORS.BRIGHT_CYAN)}
${colorize('/____/\\__, /\\___/\\__/\\___/_/ /_/ /_/___/_/ /_/\\__/\\____(_)   ', COLORS.BRIGHT_CYAN)}
${colorize('     /____/                                                  ', COLORS.BRIGHT_CYAN)}
`;
  return banner;
}

/**
 * Renders the OS information section.
 */
function renderOsSection(osInfo) {
  let out = renderSectionHeader('SYSTEM INFORMATION', SECTION_DIVIDER) + '\n';
  out += renderRow('Hostname', osInfo.hostname);
  out += renderRow(
    'Operating System',
    `${osInfo.operatingSystemName} (${osInfo.operatingSystemVersion})`
  );
  out += renderRow('Platform', osInfo.platform);
  out += renderRow('Kernel Release', osInfo.kernelRelease);
  out += renderRow('Home Directory', osInfo.homeDirectory);
  out += renderRow('System Uptime', formatUptime(osInfo.uptimeSeconds));
  return out;
}

/**
 * Renders the CPU information section.
 */
function renderCpuSection(cpuInfo) {
  let out = renderSectionHeader('CPU INFORMATION', SECTION_DIVIDER) + '\n';
  out += renderRow('Architecture', cpuInfo.architecture);
  out += renderRow('Model', cpuInfo.model);
  out += renderRow('Cores', String(cpuInfo.coreCount));
  out += renderRow(
    'Speed',
    cpuInfo.speedMhz > 0 ? `${cpuInfo.speedMhz} MHz (${cpuInfo.speedGhz} GHz)` : 'Unknown'
  );
  out += renderRow(
    'Estimated Current Load',
    renderProgressBar(cpuInfo.estimatedCurrentLoadPercent)
  );
  return out;
}

/**
 * Renders the memory information section.
 */
function renderMemorySection(memoryInfo) {
  let out = renderSectionHeader('MEMORY INFORMATION', SECTION_DIVIDER) + '\n';
  out += renderRow('Total Memory', memoryInfo.totalReadable);
  out += renderRow('Free Memory', memoryInfo.freeReadable);
  out += renderRow('Used Memory', memoryInfo.usedReadable);
  out += renderRow('Usage', renderProgressBar(memoryInfo.usagePercent));
  out += renderRow('Process RSS', memoryInfo.process.rssReadable);
  return out;
}

/**
 * Renders the network information section.
 */
function renderNetworkSection(networkInfo) {
  let out = renderSectionHeader('NETWORK INFORMATION', SECTION_DIVIDER) + '\n';

  if (networkInfo.interfaces.length === 0) {
    out += renderRow('Interfaces', 'No network interfaces detected');
    return out;
  }

  networkInfo.interfaces.forEach((iface) => {
    const ip = iface.primaryIPv4 || iface.primaryIPv6 || 'No active address';
    const label = iface.isLoopbackOnly ? `${iface.name} (loopback)` : iface.name;
    out += renderRow(label, ip);
  });

  return out;
}

/**
 * Renders the environment/runtime information section.
 */
function renderEnvironmentSection(environmentInfo) {
  let out = renderSectionHeader('RUNTIME & ENVIRONMENT', SECTION_DIVIDER) + '\n';
  out += renderRow('Node.js Version', environmentInfo.nodeVersion);
  out += renderRow('V8 Engine Version', environmentInfo.v8Version);
  out += renderRow('Username', environmentInfo.username);
  out += renderRow('Process ID', String(environmentInfo.processId));
  out += renderRow(
    'Current Working Directory',
    environmentInfo.currentWorkingDirectory
  );
  out += renderRow(
    'Safe Environment Variables Captured',
    `${environmentInfo.safeEnvironmentVariableCount} of ${environmentInfo.totalEnvironmentVariableCount} total (sensitive values excluded)`
  );
  return out;
}

/**
 * Renders the health analysis section.
 */
function renderHealthSection(health) {
  let out = renderSectionHeader('HEALTH ANALYSIS', SECTION_DIVIDER) + '\n';
  out += renderRow('Score', `${health.score}/${health.maxScore}`);
  out += renderRow('Status', colorizeHealthStatus(health.status));

  out += `${colorize('Breakdown:', COLORS.BOLD)}\n`;
  Object.entries(health.breakdown).forEach(([key, value]) => {
    const icon = value.passed ? colorize('PASS', COLORS.BRIGHT_GREEN) : colorize('PARTIAL', COLORS.BRIGHT_YELLOW);
    out += `  ${icon}  ${key} — ${value.score}/${value.maxScore} (${value.detail})\n`;
  });

  out += `\n${colorize('Recommendations:', COLORS.BOLD)}\n`;
  health.recommendations.forEach((rec) => {
    out += `  - ${rec}\n`;
  });

  return out;
}

/**
 * Renders the complete console dashboard as a single string.
 */
function renderDashboard(report) {
  let output = '';
  output += renderBanner();
  output += renderMainDivider(MAIN_DIVIDER) + '\n';
  output += colorize(`${APP_NAME} v${APP_VERSION}`, COLORS.BOLD + COLORS.BRIGHT_WHITE) + '\n';
  output += renderMainDivider(MAIN_DIVIDER) + '\n';
  output += renderRow('Timestamp', report.timestamp);

  output += renderOsSection(report.os);
  output += renderCpuSection(report.cpu);
  output += renderMemorySection(report.memory);
  output += renderNetworkSection(report.network);
  output += renderEnvironmentSection(report.environment);
  output += renderHealthSection(report.health);

  output += '\n' + renderMainDivider(MAIN_DIVIDER) + '\n';
  output += colorize(
    `Report generated in ${report.meta.generationTimeMs}ms | JSON export: ${report.meta.outputPath}`,
    COLORS.DIM
  ) + '\n';
  output += renderMainDivider(MAIN_DIVIDER) + '\n';

  return output;
}

/**
 * Assembles the full structured report object from all collector outputs
 * plus the health analysis. This is the single source of truth used both
 * for the console dashboard and the JSON export, ensuring they never
 * drift out of sync.
 */
function buildReport({ osInfo, cpuInfo, memoryInfo, networkInfo, environmentInfo, healthResult, startTime }) {
  const generationTimeMs = Date.now() - startTime;

  return {
    appName: APP_NAME,
    appVersion: APP_VERSION,
    timestamp: formatTimestamp(new Date()),
    isoTimestamp: new Date().toISOString(),
    os: osInfo,
    cpu: cpuInfo,
    memory: memoryInfo,
    network: networkInfo,
    environment: environmentInfo,
    health: healthResult,
    meta: {
      generationTimeMs,
      outputPath: path.join(OUTPUT_DIR, OUTPUT_FILE_NAME),
    },
  };
}

/**
 * Writes the report object to output/report.json. Creates the output
 * directory if it does not exist. Never throws; returns a boolean
 * indicating success.
 */
function writeJsonReport(report) {
  try {
    const dir = path.join(process.cwd(), OUTPUT_DIR);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
    const filePath = path.join(dir, OUTPUT_FILE_NAME);
    fs.writeFileSync(filePath, JSON.stringify(report, null, 2), 'utf8');
    logger.success(`JSON report successfully written to ${filePath}`);
    return true;
  } catch (err) {
    logger.error('Failed to write JSON report to disk', { error: err });
    return false;
  }
}

module.exports = {
  buildReport,
  writeJsonReport,
  renderDashboard,
};
