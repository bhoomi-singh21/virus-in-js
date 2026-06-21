'use strict';

/* ============================================================
   SYSTEM INTELLIGENCE REPORTER PRO — DASHBOARD SCRIPT
   ============================================================
   Structure:
     1. Config & constants
     2. Utility / formatting helpers
     3. Data fetching
     4. Render functions (one per dashboard section)
     5. Animation helpers (counters, rings, bars, card reveals)
     6. Background ambience (particles)
     7. Boot sequence / init
   ============================================================ */

/* ----------------------------------------------------------
   1. CONFIG & CONSTANTS
   ---------------------------------------------------------- */
const REPORT_URL = 'output/report.json';
const HEALTH_RING_CIRCUMFERENCE = 2 * Math.PI * 96; // r=96, matches SVG
const MEMORY_RING_CIRCUMFERENCE = 2 * Math.PI * 50; // r=50, matches SVG
const MIN_BOOT_TIME_MS = 900; // keep the boot animation visible briefly even on fast loads

/* ----------------------------------------------------------
   2. UTILITY / FORMATTING HELPERS
   ---------------------------------------------------------- */

/** Safely sets textContent on an element by id, with a fallback. */
function setText(id, value, fallback = 'Unknown') {
  const el = document.getElementById(id);
  if (!el) return;
  const isEmpty = value === null || value === undefined || value === '';
  el.textContent = isEmpty ? fallback : value;
}

/** Formats a byte count (used as a final fallback if *Readable fields are missing). */
function formatBytesToGB(bytes) {
  if (!Number.isFinite(bytes)) return '0.00 GB';
  return `${(bytes / (1024 ** 3)).toFixed(2)} GB`;
}

/** Formats seconds into a compact human-readable uptime string. */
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

/** Formats an ISO timestamp string into a readable local date/time. */
function formatTimestampDisplay(isoString, fallbackString) {
  if (!isoString) return fallbackString || 'Unknown';
  try {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) return fallbackString || isoString;
    return date.toLocaleString(undefined, {
      year: 'numeric',
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return fallbackString || isoString;
  }
}

/** Clamps a number between min and max. */
function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

/** Linear interpolation, used by the counting animation. */
function lerp(start, end, t) {
  return start + (end - start) * t;
}

/** Eased progress (ease-out cubic) for smoother counters/rings. */
function easeOutCubic(t) {
  return 1 - Math.pow(1 - t, 3);
}

/* ----------------------------------------------------------
   3. DATA FETCHING
   ---------------------------------------------------------- */

/**
 * Fetches and parses the backend-generated report.json.
 * Throws on network/parse failure so the caller can render an
 * error state instead of a half-populated dashboard.
 */
async function fetchReport() {
  const response = await fetch(REPORT_URL, { cache: 'no-store' });
  if (!response.ok) {
    throw new Error(`Failed to load ${REPORT_URL} (HTTP ${response.status})`);
  }
  return response.json();
}

/* ----------------------------------------------------------
   4. RENDER FUNCTIONS
   ---------------------------------------------------------- */

/** Renders the hero section: title context, identity meta, and live snapshot time. */
function renderHero(report) {
  const os = report.os || {};
  const timestampDisplay = formatTimestampDisplay(report.isoTimestamp, report.timestamp);

  setText('heroHostname', os.hostname);
  setText('heroOs', os.operatingSystemName ? `${os.operatingSystemName}` : os.platform);
  setText('heroTimestamp', timestampDisplay);

  const subtitleEl = document.getElementById('heroSubtitle');
  if (subtitleEl) {
    subtitleEl.textContent = `Live diagnostic snapshot for ${os.hostname || 'this system'} — captured ${timestampDisplay}.`;
  }
}

/** Renders the health ring, score counter, and status badge. */
function renderHealthRing(report) {
  const health = report.health || {};
  const score = clamp(Number(health.score) || 0, 0, 100);
  const status = health.status || 'Unknown';

  animateCounter('healthScoreValue', 0, Math.round(score), 1400);
  animateRingProgress('healthRingProgress', HEALTH_RING_CIRCUMFERENCE, score / 100, 1400);

  setText('healthStatusText', status);

  const badge = document.getElementById('healthStatusBadge');
  if (badge) {
    badge.classList.remove('is-warning', 'is-danger');
    if (status === 'Average') badge.classList.add('is-warning');
    if (status === 'Needs Attention') badge.classList.add('is-danger');
  }
}

/** Renders the Operating System card. */
function renderOsCard(report) {
  const os = report.os || {};
  setText('osHostname', os.hostname);
  setText('osPlatform', os.platform);
  setText('osName', os.operatingSystemName);
  setText('osVersion', os.operatingSystemVersion);
  setText('osKernel', os.kernelRelease);
  setText('osHome', os.homeDirectory);
  setText('osUptime', formatUptime(os.uptimeSeconds));
}

/** Renders the CPU Analytics card, including the animated load bar. */
function renderCpuCard(report) {
  const cpu = report.cpu || {};
  setText('cpuArch', cpu.architecture);
  setText('cpuModel', cpu.model);
  setText('cpuCores', cpu.coreCount != null ? String(cpu.coreCount) : 'Unknown');

  const speedLabel = cpu.speedMhz && cpu.speedMhz > 0
    ? `${cpu.speedMhz} MHz (${cpu.speedGhz} GHz)`
    : 'Unknown';
  setText('cpuSpeed', speedLabel);

  const load = clamp(Number(cpu.estimatedCurrentLoadPercent) || 0, 0, 100);
  animateBarWidth('cpuLoadBar', load);
  animateCounter('cpuLoadLabel', 0, Math.round(load), 1100, '%');
}

/** Renders the Memory Analytics card, including the mini ring and usage bar. */
function renderMemoryCard(report) {
  const mem = report.memory || {};
  const total = mem.totalReadable || formatBytesToGB(mem.totalBytes);
  const used = mem.usedReadable || formatBytesToGB(mem.usedBytes);
  const free = mem.freeReadable || formatBytesToGB(mem.freeBytes);

  setText('memTotal', total);
  setText('memUsed', used);
  setText('memFree', free);

  const usagePercent = clamp(Number(mem.usagePercent) || 0, 0, 100);
  animateBarWidth('memUsageBar', usagePercent);
  animateCounter('memUsageLabel', 0, Math.round(usagePercent), 1100, '%');
  animateCounter('memoryUsagePercent', 0, Math.round(usagePercent), 1100, '%');
  animateRingProgress('memoryRingProgress', MEMORY_RING_CIRCUMFERENCE, usagePercent / 100, 1100);
}

/** Renders the Network card: summary stats and per-interface mini cards. */
function renderNetworkCard(report) {
  const net = report.network || {};
  const activeCount = net.activeInterfaceCount != null ? net.activeInterfaceCount : 0;
  const connected = Boolean(net.hasNetworkConnectivity);

  setText('netActiveCount', String(activeCount));

  const dot = document.getElementById('netConnectivityDot');
  const text = document.getElementById('netConnectivityText');
  const badge = document.getElementById('netConnectivityBadge');
  if (dot && text && badge) {
    if (connected) {
      text.textContent = 'Connected';
      dot.classList.add('status-dot--live');
      badge.style.color = 'var(--success)';
    } else {
      text.textContent = 'Offline';
      dot.classList.remove('status-dot--live');
      badge.style.color = 'var(--danger)';
    }
  }

  const list = document.getElementById('ifaceList');
  if (!list) return;
  list.innerHTML = '';

  const interfaces = Array.isArray(net.interfaces) ? net.interfaces : [];

  if (interfaces.length === 0) {
    const empty = document.createElement('div');
    empty.className = 'iface-card';
    empty.innerHTML = `<span class="iface-card__name">No interfaces detected</span>`;
    list.appendChild(empty);
    return;
  }

  interfaces.forEach((iface) => {
    const card = document.createElement('div');
    card.className = 'iface-card';

    const address = iface.primaryIPv4 || iface.primaryIPv6 ||
      (Array.isArray(iface.addresses) && iface.addresses[0] ? iface.addresses[0].address : 'No address');

    const tagLabel = iface.isLoopbackOnly ? 'Loopback' : 'Active';
    const tagClass = iface.isLoopbackOnly ? '' : 'is-active';

    card.innerHTML = `
      <div>
        <div class="iface-card__name">
          <span>${escapeHtml(iface.name || 'unknown')}</span>
        </div>
        <div class="iface-card__address">${escapeHtml(address)}</div>
      </div>
      <span class="iface-card__tag ${tagClass}">${tagLabel}</span>
    `;
    list.appendChild(card);
  });
}

/** Renders the Environment card. */
function renderEnvironmentCard(report) {
  const env = report.environment || {};
  setText('envNode', env.nodeVersion);
  setText('envV8', env.v8Version);
  setText('envUser', env.username);
  setText('envPid', env.processId != null ? String(env.processId) : 'Unknown');
  setText('envCwd', env.currentWorkingDirectory);
}

/** Renders the Health Analysis breakdown rows. */
function renderHealthBreakdown(report) {
  const health = report.health || {};
  setText('healthSummaryPill', `${health.score ?? 0}/${health.maxScore ?? 100} \u2022 ${health.status ?? 'Unknown'}`);

  const list = document.getElementById('breakdownList');
  if (!list) return;
  list.innerHTML = '';

  const breakdown = health.breakdown || {};
  const labelMap = {
    memory: 'Memory Score',
    cpu: 'CPU Score',
    nodeVersion: 'Node Score',
    uptime: 'Uptime Score',
  };

  const entries = Object.entries(breakdown);

  if (entries.length === 0) {
    list.innerHTML = '<p style="color:var(--text-dim); font-size:13px;">No breakdown data available.</p>';
    return;
  }

  entries.forEach(([key, value], index) => {
    const row = document.createElement('div');
    row.className = 'breakdown-row';

    const percent = value.maxScore ? clamp((value.score / value.maxScore) * 100, 0, 100) : 0;
    const scoreClass = value.passed ? 'is-passed' : 'is-partial';

    row.innerHTML = `
      <div class="breakdown-row__label">
        <span class="breakdown-row__name">${labelMap[key] || key}</span>
        <span class="breakdown-row__detail">${escapeHtml(value.detail || '')}</span>
      </div>
      <div class="metric-bar">
        <div class="metric-bar__fill" id="breakdownBar-${index}" style="background: linear-gradient(90deg, var(--electric-blue), var(--neon-cyan)); box-shadow: 0 0 10px -2px var(--neon-cyan);"></div>
      </div>
      <span class="breakdown-row__score ${scoreClass}">${value.score}/${value.maxScore}</span>
    `;
    list.appendChild(row);

    // Animate this row's bar shortly after insertion.
    requestAnimationFrame(() => {
      setTimeout(() => {
        animateBarWidth(`breakdownBar-${index}`, percent);
      }, 150 + index * 120);
    });
  });
}

/** Renders the AI Insights / recommendations list. */
function renderInsights(report) {
  const health = report.health || {};
  const recommendations = Array.isArray(health.recommendations) ? health.recommendations : [];

  const list = document.getElementById('insightsList');
  if (!list) return;
  list.innerHTML = '';

  if (recommendations.length === 0) {
    const card = document.createElement('div');
    card.className = 'insight-card is-positive';
    card.innerHTML = `<span class="insight-card__icon">&#10003;</span><span class="insight-card__text">All systems operating within optimal parameters. No action required.</span>`;
    list.appendChild(card);
    return;
  }

  recommendations.forEach((rec) => {
    const isPositive = /no action|healthy|optimal/i.test(rec);
    const card = document.createElement('div');
    card.className = `insight-card ${isPositive ? 'is-positive' : 'is-warning'}`;
    const icon = isPositive ? '&#10003;' : '&#9888;';
    card.innerHTML = `<span class="insight-card__icon">${icon}</span><span class="insight-card__text">${escapeHtml(rec)}</span>`;
    list.appendChild(card);
  });
}

/** Renders the bottom metric strip. */
function renderMetricStrip(report) {
  const cpu = report.cpu || {};
  const mem = report.memory || {};
  const net = report.network || {};
  const env = report.environment || {};

  setText('stripCores', cpu.coreCount != null ? String(cpu.coreCount) : 'Unknown');
  setText('stripRam', mem.totalReadable || formatBytesToGB(mem.totalBytes));
  setText('stripInterfaces', net.activeInterfaceCount != null ? String(net.activeInterfaceCount) : '0');
  setText('stripNode', env.nodeVersion);
}

/** Renders the footer generation metadata. */
function renderFooter(report) {
  const meta = report.meta || {};
  setText('footerGenTime', meta.generationTimeMs != null ? `${meta.generationTimeMs}ms` : 'Unknown');
  setText('footerPath', meta.outputPath);
}

/** Escapes HTML-sensitive characters before inserting text into innerHTML. */
function escapeHtml(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/* ----------------------------------------------------------
   5. ANIMATION HELPERS
   ---------------------------------------------------------- */

/**
 * Animates a numeric counter inside an element from `start` to `end`
 * over `duration` milliseconds, using an ease-out curve.
 */
function animateCounter(elementId, start, end, duration, suffix = '') {
  const el = document.getElementById(elementId);
  if (!el) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    el.textContent = `${end}${suffix}`;
    return;
  }

  const startTime = performance.now();

  function frame(now) {
    const elapsed = now - startTime;
    const t = clamp(elapsed / duration, 0, 1);
    const eased = easeOutCubic(t);
    const value = Math.round(lerp(start, end, eased));
    el.textContent = `${value}${suffix}`;
    if (t < 1) requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}

/**
 * Animates an SVG circle's stroke-dashoffset to represent a progress
 * ring filling from 0 to `fraction` (0-1) of its circumference.
 */
function animateRingProgress(elementId, circumference, fraction, duration) {
  const el = document.getElementById(elementId);
  if (!el) return;

  const targetOffset = circumference * (1 - clamp(fraction, 0, 1));
  el.style.strokeDasharray = `${circumference}`;
  el.style.strokeDashoffset = `${circumference}`;

  // Force a reflow so the transition reliably triggers from the
  // full-offset starting state, then animate to the target.
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      el.style.transition = `stroke-dashoffset ${duration}ms cubic-bezier(0.16, 1, 0.3, 1)`;
      el.style.strokeDashoffset = `${targetOffset}`;
    });
  });
}

/** Animates a bar element's width from 0% to `percent`%. */
function animateBarWidth(elementId, percent) {
  const el = document.getElementById(elementId);
  if (!el) return;
  requestAnimationFrame(() => {
    el.style.width = `${clamp(percent, 0, 100)}%`;
  });
}

/**
 * Reveals all `.card-enter` elements in a single staggered sequence
 * based on their `data-delay` attribute. Triggered once on load so
 * every section — including content below the fold — is guaranteed
 * to animate in and remain visible, regardless of scroll position.
 */
function revealCards() {
  const elements = document.querySelectorAll('.card-enter');
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  elements.forEach((el) => {
    if (prefersReducedMotion) {
      el.classList.add('is-visible');
      return;
    }
    const delay = Number(el.dataset.delay || 0) * 70;
    setTimeout(() => el.classList.add('is-visible'), delay);
  });
}

/* ----------------------------------------------------------
   6. BACKGROUND AMBIENCE — FLOATING PARTICLES
   ---------------------------------------------------------- */

/**
 * Generates a set of ambient floating particles inside #particles.
 * Each particle gets randomized position, size, duration, delay,
 * drift distance, opacity, and color for organic variation.
 */
function initParticles(count = 28) {
  const container = document.getElementById('particles');
  if (!container) return;

  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    return; // Skip ambient motion entirely for reduced-motion users.
  }

  const colors = ['var(--neon-cyan)', 'var(--electric-blue)', 'var(--neon-purple)', 'var(--soft-pink)'];
  const fragment = document.createDocumentFragment();

  for (let i = 0; i < count; i++) {
    const particle = document.createElement('span');
    particle.className = 'particle';

    const size = 2 + Math.random() * 3.5;
    const left = Math.random() * 100;
    const duration = 14 + Math.random() * 18;
    const delay = Math.random() * -30;
    const drift = (Math.random() - 0.5) * 80;
    const opacity = 0.25 + Math.random() * 0.5;
    const color = colors[Math.floor(Math.random() * colors.length)];

    particle.style.width = `${size}px`;
    particle.style.height = `${size}px`;
    particle.style.left = `${left}%`;
    particle.style.bottom = '0';
    particle.style.color = color;
    particle.style.background = color;
    particle.style.animationDuration = `${duration}s`;
    particle.style.animationDelay = `${delay}s`;
    particle.style.setProperty('--p-drift', `${drift}px`);
    particle.style.setProperty('--p-opacity', `${opacity}`);

    fragment.appendChild(particle);
  }

  container.appendChild(fragment);
}

/* ----------------------------------------------------------
   7. BOOT SEQUENCE / INIT
   ---------------------------------------------------------- */

/** Hides the boot overlay with a fade transition. */
function hideBootScreen() {
  const boot = document.getElementById('bootScreen');
  if (boot) boot.classList.add('is-hidden');
}

/** Updates the boot screen subtext to reflect current loading stage. */
function setBootSubtext(message) {
  const el = document.getElementById('bootSubtext');
  if (el) el.textContent = message;
}

/**
 * Renders an error state in the hero section if report.json cannot be
 * loaded, instead of leaving the dashboard half-populated.
 */
function renderErrorState(error) {
  setBootSubtext('Failed to load telemetry data.');
  const subtitleEl = document.getElementById('heroSubtitle');
  if (subtitleEl) {
    subtitleEl.textContent = `Unable to load output/report.json. ${error.message || 'Please verify the backend has generated a report.'}`;
  }
  setText('healthStatusText', 'No Data');
  const badge = document.getElementById('healthStatusBadge');
  if (badge) badge.classList.add('is-danger');

  setTimeout(hideBootScreen, MIN_BOOT_TIME_MS);
}

/**
 * Runs every render function against the fetched report object.
 */
function renderDashboard(report) {
  renderHero(report);
  renderHealthRing(report);
  renderOsCard(report);
  renderCpuCard(report);
  renderMemoryCard(report);
  renderNetworkCard(report);
  renderEnvironmentCard(report);
  renderHealthBreakdown(report);
  renderInsights(report);
  renderMetricStrip(report);
  renderFooter(report);
}

/**
 * Main initialization sequence: starts ambient effects immediately
 * (they don't depend on data), fetches the report, renders the
 * dashboard, then reveals the page and tears down the boot screen.
 */
async function init() {
  const bootStart = performance.now();

  initParticles();
  revealCards();

  try {
    setBootSubtext('Reading output/report.json\u2026');
    const report = await fetchReport();

    setBootSubtext('Rendering telemetry\u2026');
    renderDashboard(report);

    const elapsed = performance.now() - bootStart;
    const remainingDelay = Math.max(0, MIN_BOOT_TIME_MS - elapsed);
    setTimeout(hideBootScreen, remainingDelay);
  } catch (error) {
    console.error('Dashboard initialization failed:', error);
    renderErrorState(error);
  }
}

document.addEventListener('DOMContentLoaded', init);
