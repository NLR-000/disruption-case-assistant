# Disruption Case Assistant — concept prototype

Class demo (Northeastern MISM 2301). Concept prototype · Illustrative data · Not affiliated with American Airlines.

## Run

```bash
npm install
npm run dev          # http://localhost:5173
```

Offline build (works from any static server, no network needed):

```bash
npm run build
npm run preview      # http://localhost:4173  (or: npx serve dist)
```

## Web link (GitHub Pages)

The demo is published from `docs/index.html`, a single self-contained file:
https://nlr-000.github.io/disruption-case-assistant/

After changing anything, run `npm run build:docs` and commit `docs/index.html`.
The same file also works offline: download it and double-click it.

## Presenter shortcuts

| Key | Action |
|---|---|
| `1` / `2` | Load Scenario 1 / 2 and reset to the opening notification |
| `R` | Reset current scenario |
| `T` | Auto-type the demo sentence |
| `A` | Agent approves |
| `H` | Hide / show presenter controls |
| `F` | Toggle fullscreen |

The control bar (top right) also has **→ Options S1 / S2** to jump straight to the options.

## Where things live

- `src/data/scenarios.ts` — all mock data (passenger, flights, times)
- `src/logic/rules.ts` — eligibility rules (plain code, not AI)
- `src/logic/intake.ts` — scripted intake parser
- `src/logic/text.ts` — summary and explanation text builders
- `src/state/` — demo state machine and keyboard shortcuts
