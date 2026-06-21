'use strict';

/**
 * formatter.js
 * Presentation-layer helpers: byte conversions, percentage formatting,
 * duration formatting, colored text helpers, and table-row rendering for
 * the console dashboard. Keeping formatting logic separate from data
 * collection keeps both layers easy to test and reason about.
 */

const { COLORS, BYTES_IN_GB, BYTES_IN_MB } = require('./constants');

/**
 * Converts a byte value into a human-readable GB string with 2 decimals.
 */
function bytesToGB(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0.00 GB';
  return `${(bytes / BYTES_IN_GB).toFixed(2)} GB`;
}

/**
 * Converts a byte value into a human-readable MB string with 2 decimals.
 */
function bytesToMB(bytes) {
  if (!Number.isFinite(bytes) || bytes < 0) return '0.00 MB';
  return `${(bytes / BYTES_IN_MB).toFixed(2)} MB`;
}

/**
 * Formats a 0-100 numeric percentage with a trailing % sign.
 */
function formatPercentage(value, decimals = 1) {
  if (!Number.isFinite(value)) return '0%';
  return `${value.toFixed(decimals)}%`;
}

/**
 * Converts a duration in seconds into a human-readable "Xd Yh Zm Ws" string.
 */
function formatUptime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return '0s';

  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const minutes = Math.floor((seconds % 3600) / 60);
  const secs = Math.floor(seconds % 60);

  const parts = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (minutes > 0) parts.push(`${minutes}m`);
  parts.push(`${secs}s`);

  return parts.join(' ');
}

/**
 * Formats a Date object into a readable "YYYY-MM-DD HH:mm:ss" local string.
 */
function formatTimestamp(date = new Date()) {
  const pad = (n) => String(n).padStart(2, '0');
  const year = date.getFullYear();
  const month = pad(date.getMonth() + 1);
  const day = pad(date.getDate());
  const hours = pad(date.getHours());
  const minutes = pad(date.getMinutes());
  const seconds = pad(date.getSeconds());
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`;
}

/**
 * Wraps text in the given ANSI color and resets afterward.
 */
function colorize(text, color) {
  return `${color}${text}${COLORS.RESET}`;
}

/**
 * Returns a colored status label based on a health score (0-100).
 */
function colorizeHealthStatus(status) {
  switch (status) {
    case 'Excellent':
      return colorize(status, COLORS.BRIGHT_GREEN);
    case 'Good':
      return colorize(status, COLORS.GREEN);
    case 'Average':
      return colorize(status, COLORS.BRIGHT_YELLOW);
    default:
      return colorize(status, COLORS.BRIGHT_RED);
  }
}

/**
 * Renders a labeled console "row": a bold cyan label on one line and the
 * value indented below it, matching the dashboard style requested.
 */
function renderRow(label, value) {
  return `${colorize(label + ':', COLORS.BOLD + COLORS.BRIGHT_CYAN)}\n${value}\n`;
}

/**
 * Renders a section header with a divider beneath it.
 */
function renderSectionHeader(title, divider) {
  return `\n${colorize(title, COLORS.BOLD + COLORS.BRIGHT_MAGENTA)}\n${colorize(
    divider,
    COLORS.DIM
  )}`;
}

/**
 * Renders the main banner divider lines in a bright color.
 */
function renderMainDivider(divider) {
  return colorize(divider, COLORS.BRIGHT_CYAN);
}

/**
 * Builds a simple ASCII progress bar, e.g. [████████--------] 50%
 */
function renderProgressBar(percent, width = 20) {
  const safePercent = Math.min(100, Math.max(0, percent));
  const filled = Math.round((safePercent / 100) * width);
  const empty = width - filled;
  return `[${'#'.repeat(filled)}${'-'.repeat(empty)}] ${formatPercentage(safePercent, 0)}`;
}

module.exports = {
  bytesToGB,
  bytesToMB,
  formatPercentage,
  formatUptime,
  formatTimestamp,
  colorize,
  colorizeHealthStatus,
  renderRow,
  renderSectionHeader,
  renderMainDivider,
  renderProgressBar,
};
