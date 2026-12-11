# Today's picks: `data/market-brief.json`

The Invest > **Today's picks** view reads one file, `data/market-brief.json`. A weekday routine (8:45 AM ET) can replace that file with fresh data and the app picks it up with no code change. The service worker serves it **network first** (cache fallback when offline), and the app re-checks it every 5 minutes while open.

Nothing in the app places trades. Everything is research ideas only, not financial advice.

## How to refresh (routine checklist)

1. Pull last close, premarket futures, Bitcoin, crypto Fear & Greed and the macro calendar. Cite a source URL for each.
2. Pick **3 to 5** liquid, widely held stocks with a real catalyst (earnings, guidance, momentum, sector move). Check each claim against two sources. Never invent numbers.
3. Set `asOf` to the time the data was gathered, with an ET offset (for example `2026-12-11T08:45:00-05:00`).
4. If the market is volatile or nothing is clean, set `mood.state` to `"caution"` (the page shows a plain "Choppy: no clean setups today" banner). An empty `ideas` array also shows the "No clean setups today" state.
5. Commit only `data/market-brief.json`. Validate with `node -e "import('./engine/market.js').then(m=>console.log(!!m.cleanBrief(JSON.parse(require('fs').readFileSync('data/market-brief.json','utf8')))))"` (must print `true`). `npm test` also validates the file.

If the file is older than 96 hours the page tells the reader it is out of date, so a skipped routine is visible, not silent.

## Schema (version 1)

```jsonc
{
  "schema": 1,                          // required, must be 1
  "asOf": "2026-12-11T01:50:00-05:00",  // required ISO time. Shown to readers as "Fri Dec 11, 1:50 AM ET"
  "session": "Thu Dec 10 close",        // short label for what the market numbers are from
  "mood": {
    "state": "caution",                 // "caution" | "normal"
    "headline": "Choppy: no clean setups today",   // <= 70 chars
    "note": "Why, in one or two plain sentences."  // <= 360 chars
  },
  "pulse": [                            // 1 to 8 tiles. Suggested ids: sp500, nasdaq, dow, vix, btc, fng
    {
      "id": "sp500",
      "label": "S&P 500",               // required
      "value": "7,046.57",              // required, display text
      "changePct": -2.91,               // number or null. Shown with an arrow and sign
      "note": "9.9% below its Oct 6 record.",
      "asOf": "Thu Dec 10, 4:00 PM ET close",
      "source": { "name": "Yahoo Finance ^GSPC", "url": "https://..." }
    }
  ],
  "macro": [                            // up to 8, any order is fine, shown as given
    { "date": "2026-12-15", "time": "8:30 AM ET", "title": "Producer prices (PPI), November", "note": "Last read: +0.3% in October.", "url": "https://..." }
  ],
  "ideas": [                            // 0 to 5 (extra entries are dropped). Empty array = "no clean setups" state
    {
      "ticker": "AVGO",                 // required, 1-5 capital letters
      "name": "Broadcom",               // required
      "kind": "guidance",               // earnings | guidance | momentum | sector | event (sets the badge color)
      "badge": "Guidance",              // badge text, <= 24 chars
      "price": "$322.66", "changePct": 1.99, "asOf": "Thu Dec 10 close",
      "thesis": "Why watch, 1 to 3 sentences with real numbers.",   // required
      "setup": "A level or setup note, stated as an observation, not a forecast.",
      "risk": "The main thing that could go wrong.",
      "url": "https://finance.yahoo.com/quote/AVGO",  // research link; defaults to the Yahoo quote page
      "sources": [ { "name": "CNBC: Broadcom Q4 results", "url": "https://..." } ]   // up to 3
    }
  ],
  "more": [                             // up to 2 "More in the market" cards
    { "id": "defense", "title": "Defensive sectors held up better", "body": "...", "tickers": ["XLP","XLV"], "url": "https://...", "asOf": "Thu Dec 10 close" }
  ],
  "sources": [ { "name": "CNBC market wrap, Dec 10", "url": "https://..." } ]   // shown under "Where this comes from"
}
```

Rules enforced by `cleanBrief` in `engine/market.js`: only `https:` URLs survive, text is trimmed and length-capped, tickers must be valid, duplicates are dropped, and a file with the wrong `schema`, an unreadable `asOf`, or no pulse and no ideas is rejected (the app then keeps the last good copy, or shows a "could not load" state with a retry button).

## On-device data

The watchlist star saves `[{t, n, at}]` in `localStorage` under `gd.stockwatch` (max 30). It never leaves the device. The last good brief is also kept under `gd.mbrief` so the view opens offline.

## Nova

"what stocks should I buy", "stock ideas", "today's market", "market brief", "how's the market" and similar open this view (navigation only).
