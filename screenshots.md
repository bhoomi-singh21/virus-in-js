# Screenshots Guide — System Intelligence Reporter Pro

A checklist for capturing the right screenshots in the right order for hackathon submission materials (slides, README, devpost/social posts).

## 1. Screenshot Checklist

- [ ] Full terminal dashboard (banner through final divider), captured in a terminal with a dark theme and colors enabled
- [ ] Close-up of the ASCII banner + app title bar
- [ ] Close-up of the Health Analysis section (score, status, breakdown, recommendations)
- [ ] Close-up of the Memory/CPU progress bars
- [ ] `output/report.json` opened in an editor (showing syntax-highlighted structured JSON)
- [ ] Project folder structure (e.g., VS Code file explorer showing `collectors/`, `services/`, `utils/`)
- [ ] Terminal showing `npm start` being run from a clean clone (proves zero-dependency claim — no `npm install` wait, or a fast one)

## 2. Which Screenshots to Capture

| # | Screenshot | Why it matters |
|---|---|---|
| 1 | Full dashboard | The "wow" shot — first impression for judges |
| 2 | Health Analysis close-up | Shows the most innovative feature isn't just data, it's analysis |
| 3 | JSON export | Proves the tool is automation-friendly, not just a pretty CLI |
| 4 | Folder structure | Signals engineering maturity / clean architecture at a glance |
| 5 | Progress bars close-up | Demonstrates attention to UX/visual polish |
| 6 | Clean install + run | Backs up the "zero dependencies" claim with proof |

## 3. Best Order to Present Them

For a slide deck or devpost gallery, present in this order to build a narrative:

1. **Folder structure** — "Here's how it's built" (signals quality before the demo)
2. **Full dashboard** — "Here's what it produces" (the payoff)
3. **Health Analysis close-up** — "Here's what makes it smart" (the innovation)
4. **JSON export** — "Here's how it plugs into other tools" (the practicality)
5. **Clean install + run** — "Here's how easy it is to use" (the accessibility)

## 4. Captions for Each Screenshot

1. **Folder structure:** "A clean three-layer architecture — collectors, services, and utils — keeps data collection, analysis, and presentation fully decoupled."

2. **Full dashboard:** "One command, one complete system report: OS, CPU, memory, network, and runtime info, rendered with a custom ANSI-colored dashboard — zero external dependencies."

3. **Health Analysis close-up:** "Beyond raw data: a weighted 0–100 Health Score with per-category breakdowns and plain-language recommendations."

4. **JSON export:** "Every report is automatically exported to `output/report.json`, ready to feed into monitoring tools, CI pipelines, or other scripts."

5. **Progress bars close-up:** "Simple ASCII progress bars make memory and CPU load instantly readable at a glance."

6. **Clean install + run:** "No npm install wait, no dependency tree — just `node index.js` on any machine with Node 14+."
