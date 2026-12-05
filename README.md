# Disruption Case Assistant — concept prototype

Class demo (Northeastern MISM 2301). **Concept prototype · Illustrative data · Not affiliated with American Airlines.**

When weather cancels a flight, the passenger gets **one case** that follows them across channels. An assistant
takes in their real constraints, shows only the flights their ticket allows (labels come from plain rules code,
not AI), and hands the case to an agent with a summary when approval is needed. Every case ends in a confirmed
flight or an automatic refund.

## Open the demo

- **Web link:** https://nlr-000.github.io/disruption-case-assistant/
- **Offline:** download [`docs/index.html`](docs/index.html) and double-click it. It's one self-contained file: no install, no Wi-Fi, no network calls.

- **Backup video:** [`backup/disruption-demo-backup.mp4`](backup/disruption-demo-backup.mp4) (78 s, 1080p), for when nothing else works.

The demo is laid out on a fixed 16:9 canvas and scales to fit any screen like a slide. Press `F` for fullscreen.

## Presenter shortcuts

Click once on the page first so it has keyboard focus. Shortcuts are ignored while you're typing in the message box.

| Key | Action |
|---|---|
| `1` / `2` | Load Scenario 1 (options available) / Scenario 2 (nothing arrives in time), reset to the notification |
| `R` | Reset the current scenario |
| `T` | Auto-type the demo sentence (also opens the case from the lock screen) |
| `Enter` | Send the message |
| `A` | Agent approves (only when a case is waiting) |
| `H` | Hide / show the presenter control bar |
| `F` | Toggle fullscreen |

The control bar also has **→ Options S1** and **→ Options S2**, which jump straight to the moment the options appear.

## Demo script (75–90 s)

1. **(10 s)** Scenario 1 loaded (`1`). Notification on the phone: AA 1873 canceled, auto-rebooked to 6:40 p.m. Tap it; the case opens. The agent side already shows the shared timeline.
2. **(15 s)** Press `T`, then `Enter`. Chips appear: arrive by 5:00 p.m., DCA/IAD/BWI, up to 1 stop. "Clear answer 12 minutes after cancellation" appears on the agent side.
3. **(15 s)** Point to the labels and reasons, the **Decided by American's rebooking rules** tag, and (scroll the phone) the **What you're owed** card.
4. **(20 s)** Tap **Request approval** on the Dulles flight. The case slides into the agent queue with the AI summary. Click **Approve** (or press `A`).
5. **(10 s)** Tap **Confirm** on the phone. Success card; the timeline shows the full story on one record.
6. **(10–15 s)** Click **→ Options S2**: "No eligible flight gets you to Cleveland by 5:00 p.m." Tap **Decline travel and get a refund** → **Yes, refund me**. Case closed · Refunded.

Optional, if asked: tap a chip (e.g. change **Arrive by** to 3 p.m.) to show the passenger can correct the AI and the rules re-run instantly. Expand "1 flight on another airline not shown" to show the rules are honest.

## Edit the story

| What | Where |
|---|---|
| Passenger, flights, times, fare, notification text, demo sentence | `src/data/scenarios.ts` (times are plain text like `t("4:52 p.m.")`) |
| Eligibility rules (Book now / Needs approval / Too late / hidden) | `src/logic/rules.ts` |
| Intake parser (what the "AI" understands) | `src/logic/intake.ts` |
| Every sentence: chips, reasons, AI summary, timeline lines, endings | `src/logic/text.ts` |

Then rebuild the single-file demo and commit it:

```bash
npm install
npm test
npm run build:docs
```

`npm run dev` runs a live-reloading version at http://localhost:5173 while you edit.

## Acceptance checklist

- [x] Runs with `npm install && npm run dev`, and as a static file with no network access (verified: zero requests)
- [x] Both scenarios play start to finish with no console errors
- [x] All keyboard shortcuts work; `R`, `1` and `2` fully reset state, including mid-typing and mid-"thinking"
- [x] Rules function has unit tests covering every label in both scenarios (`npm test`, 57 tests)
- [x] Editing a chip (e.g. deadline to 3:00 p.m.) re-labels options correctly
- [x] Readable on a projector: audience-facing text is 15 px or larger on a 1600×900 canvas, scaled up on bigger screens
- [x] "Concept prototype · Illustrative data · Not affiliated with American Airlines" visible on both panels
- [x] No real personal data, payment details, logos or network calls in demo mode
- [x] "Clear answer N minutes after cancellation" appears in both scenarios, computed from the timeline
- [x] Animations are 340 ms or less; the only deliberate wait is the 1.2 s assistant "thinking"

## Live AI (optional)

Scripted demo mode is always the default, and the web link and offline file never call any AI or network service.
For Q&A, you can run a local version where the passenger's message is interpreted live by Claude:

1. Sign in once with `ant auth login`, or copy `.env.example` to `.env` and put your `ANTHROPIC_API_KEY` in it. The key stays in the local server and is never sent to the browser.
2. Run `npm run live` and open http://localhost:8787
3. Click **Live AI: off** in the presenter bar to turn it on.

Claude (`claude-opus-5-5`, low effort, structured JSON output) only turns the passenger's words into the three
chips; the rules in `src/logic/rules.ts` still decide every label. If the call fails or takes longer than 3 seconds,
the scripted parser is used silently (the presenter bar shows a short note). Each message costs a fraction of a cent.
