# Demo Script — System Intelligence Reporter Pro

**Target length: 2–3 minutes**

---

### 0:00 – 0:25 | The Problem

> "Every developer has, at some point, needed to quickly answer: 'What is this machine actually running?' Maybe you're debugging a bug that only happens on one teammate's laptop. Maybe you're verifying a deployment target before running a script. The information exists — `os.cpus()`, `os.totalmem()`, environment variables — but it's scattered across a dozen different Node.js API calls, and there's no single place that turns it into something you can actually *read* and *act on*."

### 0:25 – 0:50 | The Solution

> "That's System Intelligence Reporter Pro — a zero-dependency Node.js CLI that collects OS, CPU, memory, network, and runtime information in one shot, scores the overall health of the machine out of 100, and gives you both a beautiful terminal dashboard *and* a structured JSON export for automation. No npm install required beyond Node itself."

**[Run `node index.js` on screen now — let the banner and colors speak for themselves.]**

### 0:50 – 1:30 | Features & Innovation

> "A few things make this more than a basic system-info script:
>
> First, the **Health Score system** — it's not just a data dump. We weight memory headroom, CPU core count, Node.js version freshness, and system uptime stability into a single 0-to-100 score with a status label, plus per-category partial credit and actionable recommendations.
>
> Second, **safety-by-design** for environment variables. Instead of dumping `process.env` — which can leak API keys or tokens — we use a strict allowlist of informational variables, *plus* a secondary regex filter that blocks anything that looks like a key, secret, token, or password, even if it accidentally ended up on the allowlist.
>
> Third, **it never crashes.** Every single collector — OS, CPU, memory, network, environment — has its own error boundary and falls back to safe defaults. We tested this on minimal/restricted environments where some `os` calls return empty data, and the report still renders cleanly."

### 1:30 – 2:10 | Technical Design

> "Architecturally, it's three clean layers: **Collectors** that only gather and validate raw data, **Services** — a health analyzer and a report generator — that turn that data into a score and a report, and shared **Utils** for logging, formatting, and validation. Everything funnels into one canonical report object, so the console dashboard and the JSON export can never drift out of sync — they're rendered from the exact same source of truth."

**[Open `output/report.json` briefly to show the structured export.]**

### 2:10 – 2:40 | Demo Walkthrough

> "Watch the dashboard: hostname, OS, and platform up top. CPU architecture, model, and a live load bar. Memory total/free/used with a usage bar. Active network interfaces — loopback is automatically filtered out from the 'active' count. Runtime info including Node version and a safe environment variable count. And at the bottom, the Health Analysis section — see the score, the status label, and the per-category breakdown with pass/partial indicators and concrete recommendations."

### 2:40 – 3:00 | Conclusion

> "This started as a 'print some system info' challenge, but we used it to demonstrate real engineering discipline: separation of concerns, defensive coding, security-conscious data handling, and a presentation layer that actually makes the data useful — all with zero external dependencies. Thank you."

---

## Presenter Tips

- Run the app live rather than showing a screenshot — the colors and banner have real impact in person.
- If the room is bright or the projector washes out colors, mention that ANSI colors are visible in a real terminal even if they're harder to see on the projected screen.
- Have `output/report.json` already generated and open in a second tab/editor so you don't lose time switching contexts.
- If asked "why no npm packages," lead with: zero supply-chain risk, runs on any Node 14+ install unmodified, and it proves the breadth of Node's built-in `os`/`process` APIs.
