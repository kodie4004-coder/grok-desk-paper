# grok-desk-nova (Cloudflare Worker)

This Worker gives Nova an AI model without putting a key in the browser. It takes `{ text, hints }` and returns one typed Nova action, `{ type, args, confidence }`. The app checks that action again and still asks for Confirm.

- Default model: Workers AI, `@cf/meta/llama-3.3-70b-instruct-fp8-fast`, through the `AI` binding. No API key is needed. On the Free plan, calls stop once the daily free Neurons are used up, so the bill stays at $0.
- Guards:
  - `ALLOWED_ORIGINS` only;
  - POST only;
  - 2 KB body cap;
  - 20 requests per minute per IP (`LIMITER`);
  - real-money words blocked before the model is called;
  - output checked against the action list;
  - no logging of user text.
- Optional provider: set `LLM_BASE_URL` and `LLM_MODEL` in `wrangler.toml`, then run `npx wrangler@latest secret put LLM_API_KEY`.

Deploy:

```
npx wrangler@latest login
npx wrangler@latest deploy
```

Then put the printed `https://grok-desk-nova.<sub>.workers.dev` URL in `../../nova-config.json`.

Local dev: create `.dev.vars` (it is git-ignored) with `ALLOWED_ORIGINS="http://localhost:8799"`, then run `npx wrangler@latest dev --remote`. Workers AI needs `--remote`.

Tests are in `tests/r10.test.mjs` (run `npm test` from the repo root).
