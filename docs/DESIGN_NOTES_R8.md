# Round 8 design notes: trust and polish (Dec 1, 2026)

Sources were fetched Dec 1, 2026 with curl. Coinbase, Kalshi and Revolut returned bot checks (403/429/Vercel checkpoint). For those three, the notes below come from my existing knowledge of their apps and are marked (known), not freshly observed.

## Vembit (vembit.com): what to borrow and what to reverse
Borrow:
- An "AI Desk" of 8 named agents shown working in a pixel-art office. Watching the bots work is fun, and it makes the abstract concrete.
- "Always double-check before anything trades; the risk agent can always say no." A visible veto step.
- A plain-English bot builder plus backtest, a trading coach on call, and the same session on phone and desktop.
- A feed and alerts for "what others are doing", plus leaderboards.

Reverse (their bad habits, and our opposite):
- Up to 1000x leverage and cross margin ("your whole balance backs every open trade"). Ours: no leverage, ever. $2 paper tickets, a daily loss limit, and a kill switch.
- The risk warning sits only in the footer. Ours: the paper label sits next to every amount, and the disclosure is at the point of decision (ticket, hero, onboarding).
- "Follow top traders" with no audited record, and streamers copy-trading on practice money. Ours: you follow paper bots only, each labeled "Paper bot" with its full after-fee record, losers included. No fake or simulated people.
- "Practice money or your real cash" in the same office, which blurs the two. Ours: live is locked in the UI and shows what a bot must prove.
- Unlicensed, with no named entity. Ours: an open-source link, "we hold no money", and a not-financial-advice notice in plain words.

## Patterns from trusted apps
- **Restrained color** (Robinhood, observed): the palette is near-black #000/#110E08, warm greys #35322D/#4D4A46/#888784, white, and one accent #CCFF00. Color is reserved for meaning (gain, loss, action). For us: keep the neon accents for hero numbers and gain/loss, and calm the secondary text and borders to warm greys.
- **Type scale** (Robinhood, observed): a clear ladder, 12/14/16/18/20/28/32/40/48/60/72 px, with separate display, text and mono faces (Capsule Sans Display/Text/Mono). For us: a 6-step scale (12, 14, 16, 20, 28, 44), tabular numerals for every amount, and mono for labels only.
- **Number formatting** (Robinhood, Public, Wealthfront): a sign, then the dollar sign, with 2 decimals under $1,000 and thousands separators. Percentages carry a sign and 2 decimals. Every rate has an "as of" date (Wealthfront: "3.55% Base APY as of 11/13/2026"; "annualized returns ... as of 11/29/2026"). For us: one shared `fmt` module for money, signed money, percent and date.
- **Disclosure placement** (Public, Robinhood): short claims up top, then a "Regulated in the US / Secure by design. Transparent by choice." block with the named entity, then the full legal footer. Each claim gets its asterisk next to the number (for example "*Options are risky..."). For us: a one-line promise near each number, plus a full "How it works / Why trust us" page.
- **Security cues** (Public: "AES 256-bit encryption, TLS"; Copilot: "Encrypted at rest and in transit · Not sold · Not used for ads · Not used to train external AI models"). Short, checkable statements in a list. For us: "No money held · No keys · No leverage · No fake traders · Code is public", each with a one-line why.
- **Business model stated** (Copilot: "You pay for Copilot Money, that's our business model"). For us: "Free, open source, no ads, no affiliate links, nothing sold."
- **Assistant that asks first** (Copilot: "It does all the tedious work, and always asks before acting"). This is our Draft-a-bet helper: it fills the ticket and does nothing until you tap Confirm.
- **Status pages** (Coinbase status, observed: a component list with "Operational" for each feed; Robinhood status: a daily "No incidents reported" log; Monarch links "System Health" in its footer). For us: a Data status page with each feed, its age, and a green/amber/red dot, linked from the footer and from Me.
- **Plain language and beginners** (Monarch: "Your home base for money clarity"; Wealthfront: "5 things to know in 5 minutes"). Short sentences, with the user's outcome first.
- **Empty states** (Monarch and Copilot, known): one illustration, one sentence saying why it is empty, and one button. Never a blank card or a raw "null".
- **Kalshi (known)**: every market shows fees before you confirm, plus a "CFTC-regulated" badge. Coinbase (known): "Learn" lessons, and a review screen showing the fee line before the Buy button. Revolut (known): big hero balance, chip-style quick actions, and a calm grey secondary UI.
- **Onboarding** (Robinhood, Public, Wealthfront): three or fewer promise cards, each one bold claim plus one sentence of proof.

## What Round 8 applies
1. AI Desk office: Vembit's office idea, made honest. Every bot card shows "Paper bot", its real stage from the gate, and today's after-fee P&L.
2. Bot ladder: Backtest > Paper > Live, with requirements taken from LIVE_READINESS and the edge gate. Live is locked.
3. Draft a bet: Copilot's "asks before acting" plus Kalshi's fee-before-confirm.
4. Follow: paper bots and coin picks only, with real records.
5. Trust pass: the type scale, calmer greys, a shared number format, a trust page, a data status page, empty and error states, and 3 promise cards in onboarding.
