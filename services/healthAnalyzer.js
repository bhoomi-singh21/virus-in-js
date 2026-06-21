'use strict';

/**
 * healthAnalyzer.js
 * Computes a 0-100 "System Health Score" from collected system data, using
 * the weighting scheme defined in utils/constants.js:
 *   - Memory: +40 if free memory percentage >= 70%
 *   - CPU:    +30 if core count >= 4
 *   - Node:   +20 if Node.js major version >= 16 (modern/maintained)
 *   - Uptime: +10 if system uptime >= 5 minutes (considered "stable",
 *             i.e. not in the middle of a fresh boot/crash loop)
 *
 * Partial credit is also computed for each category so the report can
 * show a nuanced breakdown rather than only all-or-nothing scoring.
 */

const logger = require('../utils/logger');
const { clampScore, safeNumber } = require('../utils/validator');
const { HEALTH_WEIGHTS, HEALTH_STATUS_THRESHOLDS } = require('../utils/constants');

/**
 * Scores the memory category. Full marks if free % >= threshold,
 * otherwise proportional partial credit.
 */
function scoreMemory(memoryInfo) {
  const freePercent = safeNumber(memoryInfo.freePercent, 0);
  const threshold = HEALTH_WEIGHTS.MEMORY_FREE_THRESHOLD_PERCENT;
  const maxScore = HEALTH_WEIGHTS.MEMORY_SCORE;

  if (freePercent >= threshold) return maxScore;

  const partial = (freePercent / threshold) * maxScore;
  return Number(clampScore(partial, 0, maxScore).toFixed(2));
}

/**
 * Scores the CPU category. Full marks if core count >= threshold,
 * otherwise proportional partial credit.
 */
function scoreCpu(cpuInfo) {
  const coreCount = safeNumber(cpuInfo.coreCount, 0);
  const threshold = HEALTH_WEIGHTS.CPU_CORE_THRESHOLD;
  const maxScore = HEALTH_WEIGHTS.CPU_SCORE;

  if (coreCount >= threshold) return maxScore;
  if (coreCount <= 0) return 0;

  const partial = (coreCount / threshold) * maxScore;
  return Number(clampScore(partial, 0, maxScore).toFixed(2));
}

/**
 * Scores the Node.js version category. Full marks if major version is
 * considered modern (>= threshold), otherwise zero (older runtimes lose
 * the full category since they may lack important security patches).
 */
function scoreNodeVersion(environmentInfo) {
  const major = safeNumber(environmentInfo.nodeVersionMajor, 0);
  const threshold = HEALTH_WEIGHTS.NODE_VERSION_THRESHOLD_MAJOR;
  const maxScore = HEALTH_WEIGHTS.NODE_VERSION_SCORE;

  if (major >= threshold) return maxScore;
  if (major <= 0) return 0;

  const partial = (major / threshold) * maxScore;
  return Number(clampScore(partial, 0, maxScore).toFixed(2));
}

/**
 * Scores the system uptime category. Full marks if uptime exceeds the
 * "stable" threshold, otherwise proportional partial credit.
 */
function scoreUptime(osInfo) {
  const uptime = safeNumber(osInfo.uptimeSeconds, 0);
  const threshold = HEALTH_WEIGHTS.UPTIME_STABLE_THRESHOLD_SECONDS;
  const maxScore = HEALTH_WEIGHTS.UPTIME_SCORE;

  if (uptime >= threshold) return maxScore;

  const partial = (uptime / threshold) * maxScore;
  return Number(clampScore(partial, 0, maxScore).toFixed(2));
}

/**
 * Maps a numeric score (0-100) to a human-readable status label.
 */
function getStatusLabel(score) {
  const match = HEALTH_STATUS_THRESHOLDS.find((t) => score >= t.min);
  return match ? match.label : 'Needs Attention';
}

/**
 * Generates a short, plain-language recommendation per category based on
 * the score achieved, to make the report actionable rather than purely
 * numeric.
 */
function buildRecommendations(breakdown) {
  const recommendations = [];

  if (breakdown.memory.score < HEALTH_WEIGHTS.MEMORY_SCORE) {
    recommendations.push(
      'Free memory is below the healthy threshold. Consider closing unused applications or increasing available RAM.'
    );
  }
  if (breakdown.cpu.score < HEALTH_WEIGHTS.CPU_SCORE) {
    recommendations.push(
      'CPU core count is below the recommended minimum for heavy workloads. Consider workload-appropriate hardware.'
    );
  }
  if (breakdown.nodeVersion.score < HEALTH_WEIGHTS.NODE_VERSION_SCORE) {
    recommendations.push(
      'Node.js version appears outdated. Upgrading to a current LTS release is recommended for performance and security.'
    );
  }
  if (breakdown.uptime.score < HEALTH_WEIGHTS.UPTIME_SCORE) {
    recommendations.push(
      'System uptime is short. This is expected after a reboot, but frequent restarts may indicate instability.'
    );
  }

  if (recommendations.length === 0) {
    recommendations.push('All monitored categories are within healthy ranges. No action needed.');
  }

  return recommendations;
}

/**
 * Computes the full health analysis from previously collected data.
 * @param {object} data - { osInfo, cpuInfo, memoryInfo, environmentInfo }
 * @returns {object} Health score, status, breakdown, and recommendations.
 */
function analyzeHealth(data) {
  try {
    const { osInfo, cpuInfo, memoryInfo, environmentInfo } = data;

    const memoryScore = scoreMemory(memoryInfo);
    const cpuScore = scoreCpu(cpuInfo);
    const nodeScore = scoreNodeVersion(environmentInfo);
    const uptimeScore = scoreUptime(osInfo);

    const breakdown = {
      memory: {
        score: memoryScore,
        maxScore: HEALTH_WEIGHTS.MEMORY_SCORE,
        passed: memoryScore >= HEALTH_WEIGHTS.MEMORY_SCORE,
        detail: `${memoryInfo.freePercent}% free (threshold: ${HEALTH_WEIGHTS.MEMORY_FREE_THRESHOLD_PERCENT}%)`,
      },
      cpu: {
        score: cpuScore,
        maxScore: HEALTH_WEIGHTS.CPU_SCORE,
        passed: cpuScore >= HEALTH_WEIGHTS.CPU_SCORE,
        detail: `${cpuInfo.coreCount} cores (threshold: ${HEALTH_WEIGHTS.CPU_CORE_THRESHOLD})`,
      },
      nodeVersion: {
        score: nodeScore,
        maxScore: HEALTH_WEIGHTS.NODE_VERSION_SCORE,
        passed: nodeScore >= HEALTH_WEIGHTS.NODE_VERSION_SCORE,
        detail: `v${environmentInfo.nodeVersionMajor} (threshold: v${HEALTH_WEIGHTS.NODE_VERSION_THRESHOLD_MAJOR})`,
      },
      uptime: {
        score: uptimeScore,
        maxScore: HEALTH_WEIGHTS.UPTIME_SCORE,
        passed: uptimeScore >= HEALTH_WEIGHTS.UPTIME_SCORE,
        detail: `${Math.round(osInfo.uptimeSeconds)}s (threshold: ${HEALTH_WEIGHTS.UPTIME_STABLE_THRESHOLD_SECONDS}s)`,
      },
    };

    const totalScore = clampScore(
      memoryScore + cpuScore + nodeScore + uptimeScore,
      0,
      100
    );

    const status = getStatusLabel(totalScore);
    const recommendations = buildRecommendations(breakdown);

    return {
      score: Number(totalScore.toFixed(2)),
      maxScore: 100,
      status,
      breakdown,
      recommendations,
    };
  } catch (err) {
    logger.error('Failed to analyze system health', { error: err });
    return {
      score: 0,
      maxScore: 100,
      status: 'Needs Attention',
      breakdown: {},
      recommendations: ['Health analysis failed. See logs for details.'],
      analysisError: err.message,
    };
  }
}

module.exports = {
  analyzeHealth,
  scoreMemory,
  scoreCpu,
  scoreNodeVersion,
  scoreUptime,
  getStatusLabel,
};
