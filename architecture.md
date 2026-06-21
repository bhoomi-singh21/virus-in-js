# Architecture — System Intelligence Reporter Pro

## 1. System Design Overview

System Intelligence Reporter Pro follows a three-layer architecture:

```
┌─────────────────────────────────────────────────────────┐
│                        index.js                          │
│              (Orchestration / Entry Point)                │
└───────────────────────────┬───────────────────────────────┘
                            │
        ┌───────────────────┼───────────────────┐
        ▼                   ▼                   ▼
┌───────────────┐  ┌──────────────────┐  ┌────────────────┐
│   COLLECTORS   │  │     SERVICES      │  │     UTILS      │
│  (data layer)  │─▶│ (analysis/output) │◀─│  (shared logic) │
└───────────────┘  └──────────────────┘  └────────────────┘
```

Each layer has exactly one job:

- **Collectors** gather raw data from Node's `os`/`process` APIs and sanitize it. They know nothing about scoring, formatting, or files.
- **Services** consume collector output. `healthAnalyzer` scores it; `reportGenerator` assembles, renders, and persists it. They know nothing about *how* data was collected.
- **Utils** provide stateless helper functions (constants, logging, validation, formatting) used by both other layers. They depend on nothing else in the project.

This one-directional dependency flow (Collectors → Services → Output, with Utils available to everyone) prevents circular dependencies and keeps each file independently testable.

## 2. Data Flow

```
 ┌──────────┐
 │ index.js │
 └────┬─────┘
      │ 1. invoke each collector (isolated try/catch)
      ▼
 ┌─────────────────────────────────────────────┐
 │ osCollector │ cpuCollector │ memoryCollector │
 │ networkCollector │ environmentCollector      │
 └────┬────────────────────────────────────────┘
      │ 2. return validated, sanitized data objects
      ▼
 ┌────────────────────┐
 │ healthAnalyzer.js   │  3. compute weighted 0-100 score
 └────┬────────────────┘
      │ 4. score + breakdown + recommendations
      ▼
 ┌────────────────────┐
 │ reportGenerator.js  │  5. merge into one report object
 └────┬────────────────┘
      │
      ├─▶ 6a. renderDashboard()  ──▶ console.log (ANSI dashboard)
      │
      └─▶ 6b. writeJsonReport()  ──▶ output/report.json
```

Each collector executes independently and synchronously. There is no shared mutable state between collectors — each receives nothing as input and returns a self-contained plain object. This means collectors can be reordered, run in parallel (if ever converted to async), or unit-tested in total isolation.

## 3. Component Responsibilities

### `index.js`
- Single entry point.
- Wires collectors → health analyzer → report generator in sequence.
- Provides an additional `runCollectorSafely` wrapper around each collector call as a second line of defense against unexpected exceptions.
- Wraps the entire pipeline in a top-level `try/catch` so the process always exits cleanly.

### `collectors/`
Each file exports one `collectXInfo()` function:

| File | Responsibility |
|---|---|
| `osCollector.js` | Hostname, platform, OS name/version, kernel release, home/temp dirs, uptime |
| `cpuCollector.js` | Architecture, model, core count, speed, estimated load, load averages |
| `memoryCollector.js` | Total/free/used system memory, process memory (RSS/heap/external) |
| `networkCollector.js` | All network interfaces, loopback detection, primary IPv4/IPv6 |
| `environmentCollector.js` | Node/V8 version, PID, CWD, username, **allowlisted** env vars only |

Every collector:
1. Wraps its logic in `try/catch`.
2. Validates every raw value through `utils/validator.js` helpers (`safeString`, `safeNumber`, `safeArray`, etc.) before returning it.
3. Returns a fully-populated fallback object (never `undefined`/partial) if anything fails.

### `services/healthAnalyzer.js`
- Pure function: `analyzeHealth(data) -> { score, status, breakdown, recommendations }`.
- Computes four independent sub-scores (memory, CPU, Node version, uptime) using thresholds defined once in `utils/constants.js`.
- Each sub-score supports **partial credit** — e.g., 2 cores out of a 4-core threshold yields half the CPU points rather than an all-or-nothing result.
- Maps the final 0–100 total to a status label (Excellent / Good / Average / Needs Attention) via threshold table lookup.

### `services/reportGenerator.js`
- `buildReport()` merges all collector + health data into one canonical object — the single source of truth for both the console view and the JSON export, so they can never drift out of sync.
- `renderDashboard()` is purely presentational: takes the report object, returns a big formatted string with ANSI colors, section headers, and progress bars.
- `writeJsonReport()` handles all filesystem I/O for the export, including directory creation and write-failure handling.

### `utils/`
| File | Responsibility |
|---|---|
| `constants.js` | All magic numbers/strings: health weights, color codes, env allowlist, file paths |
| `logger.js` | Leveled console logging + optional persistent log file, with color-coded output |
| `validator.js` | Type-safe getters (`safeString`, `safeNumber`, `safeArray`, `safeObject`, `clampScore`) |
| `formatter.js` | Byte/percentage/uptime/timestamp formatting, ANSI colorizing, progress bars, row rendering |

## 4. Collector Architecture

Collectors follow a consistent internal pattern to make the codebase predictable:

```javascript
function collectXInfo() {
  try {
    // 1. Call Node's os/process APIs
    // 2. Pass every raw value through a validator helper
    // 3. Return a fully-populated, typed object
  } catch (err) {
    // 4. Log the error
    // 5. Return a fully-populated fallback object (same shape, safe defaults)
  }
}
```

This guarantees that `reportGenerator.js` and `healthAnalyzer.js` never need to defensively check `if (data.cpu) ...` — the shape of the returned object is guaranteed regardless of whether collection succeeded.

## 5. Service Architecture

Services are intentionally **pure functions** wherever possible:

- `analyzeHealth(data)` has no side effects — same input always produces the same output. This made it straightforward to reason about and verify the scoring math during development.
- `buildReport(...)` is also pure — it just shapes data.
- Only `writeJsonReport()` and `renderDashboard()`'s caller (`index.js`, via `console.log`) touch the outside world (filesystem, stdout), and both are isolated to the very end of the pipeline.

## 6. Why No External Dependencies?

The challenge explicitly called for "no unnecessary external packages." Every requirement — colored terminal output, ASCII banners, progress bars, JSON export — is achievable with raw ANSI escape codes and Node's `fs`/`os`/`process` core modules. Avoiding dependencies also means the project has zero supply-chain surface area and will keep running unmodified on any Node.js v14+ installation, indefinitely.

## 7. Safety-by-Design

Two layers protect against accidental sensitive data exposure in the environment collector:

1. **Allowlist** (`SAFE_ENV_VAR_ALLOWLIST` in `constants.js`) — only variables explicitly listed are ever considered.
2. **Pattern filter** (`SENSITIVE_KEY_PATTERNS`) — even if a sensitive-sounding name were accidentally added to the allowlist later, this regex-based check would block it.

This "allowlist + pattern-based safety net" combination means the project is safe to demo on a real laptop without fear of leaking tokens or credentials that might be set in the shell environment.
