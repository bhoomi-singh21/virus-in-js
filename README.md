# System Intelligence Reporter Pro

A professional, cross-platform Node.js CLI tool that collects system information, computes a System Health Score, renders a colorful console dashboard, and exports a structured JSON report — built with zero external dependencies.

---

## 1. Project Overview

System Intelligence Reporter Pro is a diagnostic dashboard for any machine running Node.js. It reads operating system, CPU, memory, network, and runtime/environment data using only Node's built-in `os` and `process` modules, then presents it as a polished terminal report and a machine-readable JSON file.

It was built for a hackathon as an exploration of how far a "system info" challenge can be pushed using clean architecture, defensive coding, and presentation polish — without adding a single third-party package.

## 2. Objective

The objective is to demonstrate that a deceptively simple challenge ("print some system info") can be solved like a real engineering project:

- Modular, single-responsibility code organization
- A scoring/analysis layer on top of raw data
- Safe handling of environment variables (no secret leakage)
- Resilience: the app should never crash, regardless of platform quirks
- A presentation layer good enough to demo confidently in 2–3 minutes

## 3. Features

**Core data collected:**

| Category | Data Points |
|---|---|
| Operating System | OS name, version, platform, kernel release, hostname, home directory, uptime |
| CPU | Architecture, model, core count, clock speed, estimated current load, load averages |
| Memory | Total, free, used, usage %, process RSS/heap |
| Network | All interfaces, active vs. loopback-only, primary IPv4/IPv6 addresses |
| Runtime/Environment | Node.js version, V8 version, PID, PPID, CWD, username, allowlisted env vars |

**Advanced features:**

- Beautiful ASCII banner and ANSI-colored terminal output (no dependency required)
- System Health Score (0–100) with category breakdown and recommendations
- Progress-bar visualizations for CPU load and memory usage
- Automatic JSON export to `output/report.json`
- Centralized logger with optional persistent log file (`output/app.log`)
- Defense-in-depth environment variable filtering (allowlist + sensitive-keyword pattern matching)
- Every collector wrapped in its own error boundary — a single failing API call never crashes the app

## 4. Folder Structure

```
project/
├── package.json
├── index.js
├── collectors/
│   ├── osCollector.js
│   ├── cpuCollector.js
│   ├── memoryCollector.js
│   ├── networkCollector.js
│   └── environmentCollector.js
├── services/
│   ├── healthAnalyzer.js
│   └── reportGenerator.js
├── utils/
│   ├── formatter.js
│   ├── logger.js
│   ├── validator.js
│   └── constants.js
├── output/
│   └── report.json
├── README.md
├── architecture.md
├── demo_script.md
└── screenshots.md
```

## 5. Installation

No external dependencies are required — the project uses only Node.js core modules.

```bash
git clone <your-repo-url>
cd system-intelligence-reporter-pro
npm install
```

`npm install` will complete instantly since the dependency list is empty; it exists mainly to set up `node_modules` for any future tooling.

**Requirements:** Node.js v14 or later (the health analyzer specifically checks whether you're on v16+, since that's the threshold used for the "modern Node" score).

## 6. Usage

```bash
npm start
# or
node index.js
# or
npm run report
```

Each run prints the dashboard to the terminal and writes (or overwrites) `output/report.json`.

## 7. Sample Output

```
===================================================
System Intelligence Reporter Pro v1.0.0
===================================================
Timestamp:
2026-06-21 16:30:00

SYSTEM INFORMATION
---------------------------------------------------
Hostname:
DESKTOP-ABC123

Operating System:
Windows (10.0.22631)

Platform:
win32

CPU INFORMATION
---------------------------------------------------
Architecture:
x64

Model:
Intel Core i7-12700K

Cores:
8

MEMORY INFORMATION
---------------------------------------------------
Total Memory:
16.00 GB

Free Memory:
10.10 GB

Usage:
[#######-------------] 37%

HEALTH ANALYSIS
---------------------------------------------------
Score:
92/100

Status:
Excellent
```

(Actual output includes ANSI colors when run in a real terminal.)

## 8. Code Flow

1. `index.js` calls each collector function, wrapped in a safety net (`runCollectorSafely`).
2. Each collector (`osCollector`, `cpuCollector`, etc.) independently gathers its slice of data using Node's `os`/`process` APIs, validating and sanitizing every value via `utils/validator.js`.
3. `services/healthAnalyzer.js` consumes the collected data and produces a weighted 0–100 score plus a category breakdown and recommendations.
4. `services/reportGenerator.js` merges everything into one report object, renders the ANSI dashboard, and writes the JSON export.
5. `index.js` prints the dashboard and reports total execution time.

## 9. Strategy

The guiding strategy was **separation of concerns**: collection, analysis, and presentation never mix. This makes the project easy to extend — for example, adding a disk-usage collector means adding one new file in `collectors/`, plugging its output into `reportGenerator.js`, and nothing else needs to change.

A second strategy was **defensive-by-default**: every external API call (`os.cpus()`, `os.networkInterfaces()`, `os.userInfo()`, etc.) is assumed to be able to fail or return surprising data on *some* platform, so every collector validates its inputs and has a documented fallback.

## 10. Architecture Explanation

See `architecture.md` for the full system design write-up, including ASCII diagrams of data flow and component responsibilities. In short:

- **Collectors** are pure data-gathering modules — no formatting, no console output.
- **Services** consume collector output: `healthAnalyzer` scores it, `reportGenerator` formats and persists it.
- **Utils** are shared, stateless helpers used by every other layer (constants, logging, validation, formatting).

## 11. Error Handling

- Every collector function has its own internal `try/catch` and returns a safe fallback object on failure rather than throwing.
- `index.js` wraps every collector call in an additional `runCollectorSafely` safety net.
- The entire `main()` function is wrapped in a top-level `try/catch` so even an unforeseen failure exits gracefully with a logged error instead of an unhandled crash.
- Unsupported platforms are detected (`isKnownPlatform`) and logged as a warning rather than treated as a fatal error.
- Missing or empty values (e.g., `os.cpus()` returning an empty array on certain restricted environments) fall back to clearly labeled defaults like `"Unknown"` or `0`, never `undefined` or `NaN` in the final report.

## 12. JSON Export Explanation

After each run, the full report object — identical in content to what's shown on screen — is serialized to `output/report.json`. This makes the tool useful beyond the terminal: the JSON can be ingested by monitoring dashboards, CI pipelines, or other scripts. The output directory is created automatically if it doesn't exist, and write failures are logged without crashing the app (the console report is still considered a successful run even if the disk write fails).

## 13. Future Improvements

- Historical trend tracking by appending timestamped snapshots instead of overwriting `report.json`
- A `--watch` mode that re-renders the dashboard on an interval
- Disk usage and battery status collectors
- A `--format json` CLI flag to print raw JSON to stdout instead of the dashboard
- Configurable health score weights via a `config.json` file
- Optional HTML report export for sharing without a terminal

## 14. Learning Outcomes

Building this project reinforced:

- How much can be done with Node.js's built-in modules alone — no dependency on `systeminformation` or similar packages was needed
- The value of allowlisting (vs. blocklisting) when handling potentially sensitive data like environment variables
- Why isolating failure domains (per-collector error boundaries) produces much more reliable CLI tools than a single top-level `try/catch`
- How a simple weighted scoring system can turn raw diagnostic data into something immediately actionable for a user

## Safety Note

This tool only reads data that is already exposed through standard, publicly documented Node.js APIs (`os` and `process` core modules). It does not access the network, does not transmit any data anywhere, does not read arbitrary environment variables (only an explicit allowlist, with a secondary keyword-based filter as a safety net), and performs no write operations outside of its own `output/` folder.
