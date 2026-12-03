# Nova, the in-app manager

Nova is the orb button on every tab. Tap it to open the full-screen manager. It does real things inside the app: goals, budgets, savings plans, side income, paper portfolios, alerts, follows, desk limits, the Time Machine, and a weekly check-in. It also writes a daily plan from your own data.

## How it works

1. **Interpret** (`engine/manager.js` `interpret`). Keyword rules in the browser turn your words into one typed action, `{ type, args }`. There is no API key and nothing is sent anywhere.
2. **Plan** (`plan`). The action becomes a preview card that lists the exact store changes (`ops: [{ store, after }]`). Nothing is written at this step.
3. **Confirm** (app.js `novaApply`). Only a tap on Confirm writes the stores. The values from before the change are kept in `gd.manager`, so Undo puts them back.

The stores are all in localStorage on this device: `gd.goals`, `gd.budgets`, `gd.plans`, `gd.hustles`, `gd.portfolios`, `gd.alertRules`, `gd.follow`, `gd.bets`, `gd.checkin`, `gd.tm` and `gd.tickerWatch`.

## Hard limits

- There is no action that moves money, places an order, links a bank or touches a wallet. `ACTIONS` is the complete list.
- Words that ask for real money are blocked before parsing. That covers transfer, deposit, withdraw, wire, link a bank, wallet, seed phrase, go live, real orders, leverage and margin. Nova answers with one line that points to `docs/LIVE_READINESS.md`.
- Desk settings go through `normalizeBetSettings`, so `paper: true` and `liveExecution: false` are forced and the stake limits apply. Nova never writes gate data, and limits only ever stop new paper lines.
- The daily plan uses real data only: your balances, goals, budgets, the rate board, `data/bets.json` and `data/focus.json`. When a file has not loaded, the plan says so instead of guessing.

## Plugging in a model later

`INTENT_SCHEMA` lists every action with its arguments. A model, run by the runner and never in the browser, can return the same JSON, `{ type, args, confidence, text }`. `fromModel(json)` then sends it through the same gate: an unknown type falls back to help, and real-money text is still blocked. After that, `plan()` builds the preview exactly as it does for the rules, and nothing changes without Confirm. No key ever ships in the client.

## Art

The character art was made with Higgsfield:
- GPT Image 2.6 (high) made the character, its moods (thinking, happy, caution) and the Home banner.
- Seedance 2.5 made the idle and working loops. They are 5-second seamless loops (the first and last frames match), encoded as webm and mp4 at 360px.

The hero shows a still image instead of a video when reduced motion is on, or when the app's own motion switch is off.
