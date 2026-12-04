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

## The AI model (optional)

Nova can hand unclear wording to an AI model. The model reads the words and nothing else. It never writes anything.

**Flow.** The keyword engine always runs first, in the browser. The model is asked only when all of these hold:
- `nova-config.json` has an `endpoint`;
- the user has not turned AI off (the link at the bottom of Nova; stored as `gd.novaAi`);
- the device is online;
- the keyword confidence is below 0.85;
- the request is neither blocked nor an undo.

The browser POSTs `{ text, hints }`. The hints are goal, portfolio, bot and coin names and ids, budget categories, tickers and today's date. They carry no balances or amounts. The request goes to a Cloudflare Worker (`worker/nova-proxy`), which returns one typed action, `{ type, args, confidence }`.

**Checks, in order:**
1. Worker: allowed origin only, POST only, a 2 KB body cap, a per-IP rate limit (20 per minute), and real-money words blocked before the model is called. The answer must be one of the action types in `INTENT_SCHEMA` (JSON mode, temperature 0). User text is never logged (`observability` is off).
2. Browser: `fromModel()` runs the real-money check on the user's own words, then `sanitizeArgs()`:
   - only the declared keys for that action are kept;
   - numbers are clamped;
   - goal, portfolio, bot and coin ids must already exist;
   - tabs and explain topics must be on the list.
   Anything else falls back to the keyword result or to help.
3. `plan()` builds the usual preview, which is tagged **AI**. Nothing changes until Confirm, and Undo works the same.

**Fallback.** If the endpoint is empty, AI is off, or the Worker times out (6 s), errors or hits its limit, Nova uses the keyword engine with no visible break.

**Keys.** The default model is Workers AI (`@cf/meta/llama-3.3-70b-instruct-fp8-fast`) through the Worker's `AI` binding, so there is no API key at all. On the Workers Free plan, Workers AI requests simply fail once the 10,000 free Neurons for the day are used up, so the bill stays at $0.

To use Groq, OpenAI, xAI or Gemini instead:
1. Set `LLM_BASE_URL` and `LLM_MODEL` in `wrangler.toml`.
2. Store the key with `npx wrangler@latest secret put LLM_API_KEY`, or in the Cloudflare dashboard under Worker → Settings → Variables and Secrets. Never put it in the repo, in `nova-config.json`, or in chat.

**Rough cost** (Cloudflare pricing, Dec 2026). One request is about 1,300 input tokens (the prompt is built from the schema) plus about 60 output tokens.

| Model | Cost per 1,000 model calls | Free calls per day |
|---|---|---|
| `llama-3.3-70b-instruct-fp8-fast` | about $0.52 | about 200 |
| `llama-3.1-8b-instruct-fp8-fast` (set `MODEL`) | about $0.08 | about 1,300 |

Clear wording never reaches the model, so most messages cost nothing.

### Turning it on (one time, about 10 minutes)
1. Create a free Cloudflare account at https://dash.cloudflare.com/sign-up.
2. In this repo, run:
   ```
   cd worker/nova-proxy
   npx wrangler@latest login
   npx wrangler@latest deploy
   ```
   `login` opens a browser to approve. `deploy` prints a URL like `https://grok-desk-nova.<your-subdomain>.workers.dev`.
3. Put that URL in `nova-config.json` as `"endpoint"` and commit it. A URL is not a secret. This is now set to `https://grok-desk-nova.kodie4004-5e9knf.workers.dev`.
4. Open Nova and type something loose, like "toss a hundy at the trip". The preview should carry the **AI** tag.

To switch AI off for everyone, set `"endpoint": ""`. To switch it off on one device, use "Turn AI off" in Nova.

## Art

The character art was made with Higgsfield:
- GPT Image 2.6 (high) made the character, its moods (thinking, happy, caution) and the Home banner.
- Seedance 2.5 made the idle and working loops. They are 5-second seamless loops (the first and last frames match), encoded as webm and mp4 at 360px.

The hero shows a still image instead of a video when reduced motion is on, or when the app's own motion switch is off.
