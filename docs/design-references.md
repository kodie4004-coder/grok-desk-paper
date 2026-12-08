# Design references and QA lessons

How Questpenny borrows from apps people already love, without copying their
assets or code. Only public pages and public UI were studied (no decompiling).
Reference screenshots live on the build box (`/workspace/redesign/r14/refs/`),
not in this repo, because they are other companies' work.

## What we looked at

| App | What we saw | What we took |
| --- | --- | --- |
| **Duolingo** (duolingo.com) | A white canvas, one green call to action with a solid "lip" under it, rounded type, a mascot doing the emotional work, short lessons on a path, streaks, XP, hearts and full-screen celebrations | Pressable buttons with a lip that sink when tapped. Rounded type (Nunito, OFL). Path, streak, XP and hearts for lessons and challenges. A celebration after every finished unit. |
| **Setup Rush** (setuprush.com) | Its public CSS uses a warm near-black (`#0a0a0b`), off-white text (`#f4f3ef`), one hot accent (`#ff5a1f`), a condensed display face, Geist Mono for numbers and a fast ease-out (`cubic-bezier(.23,1,.32,1)`). Real candles, a hold-to-ride gesture, big P&L chips and "+2 COMBO" pops | One loud accent per screen. Mono, tabular numbers for money. Ease-out motion under 200 ms. Games built on real data with instant, juicy feedback. |
| **Coinbase Learn** | Calm white cards, a blue primary, pill filter chips, short article cards tagged "Beginner's guide" | Light theme cards float on soft shadows instead of heavy borders. Filter chips. Plain-English headlines. |
| **GMGN** | Dense dark trading tables, tiny stat tags, tabbed lists (New, Almost bonded, Migrated), an icon bottom nav | Status tags on cards. Tabs for list states. Nothing more: density belongs in the lab, not the home screen. |
| **Webull** | Navy and blue, strong social proof, a big serif headline | Trust lines (sources, "paper only") placed next to the number they qualify. |
| **pump.fun** | Bot check (Cloudflare) blocked the automated visit, so we did not get past it. From public knowledge: neon green on black, a progress bar to a goal (the bonding curve) and a live feed | A progress bar toward a concrete goal (used for savings challenges). We did not copy hype mechanics. |
| **Fidelity Learning Center** | The automated visit failed (HTTP/2 error). From public knowledge: topic filters, reading time and plain trust-first copy | Reading time on lessons. A sober tone for anything about real money. |

## Design rules we follow now

1. **Tokens, not hex.** Every color in `styles.css` is a `--c-*` token. `tools/theme-tokens.py` writes the dark value (unchanged) and derives a light value: it flips the lightness and then darkens until text clears 4.9:1 on white. A test fails if a raw hex color appears outside `:root` or a light-theme rule.
2. **Art heroes are dark islands.** Neon art doesn't work on white. Hero cards with art (`.fr-hero`, `.sv-hero`, `.ac-hero`, `.bk-hero`, `.cx-hero`, `.rs-hero.has-art`, `.lab-banner`) reset the tokens to their dark values in light theme. Paper (`.rs-doc`, `.rs-paper`) keeps print colors in both themes.
3. **Inline accent colors need an ink.** A per-item `--ac` color used as text gets `--ac-ink`: the same color in dark theme, mixed 45% toward black in light.
4. **One primary action per card,** with a lip under it. Secondary buttons get a quieter lip. A pressed button sinks by 3px. Reduced motion turns it off.
5. **Numbers are tabular mono.** Money never jumps when it changes.
6. **Motion:** ease-out, 80–200 ms for taps and up to 600 ms for celebrations. Always respect `prefers-reduced-motion`.
7. **Honesty beats hype.** Every number carries its source and "paper" or "example" label. We never invent listings, traders or results.

## QA lessons

- **Measure contrast in the page instead of guessing.** `runner/contrast-audit.js` walks every text node, finds its real background and reports anything under the bar. Smoke runs it in light and dark on the five main tabs. It skips text over images and gradients, so check those visually.
- **Screenshot every screen in both themes at phone size** (390×844) before and after each change, and look at them side by side.
- **Custom properties resolve where they are declared.** A token re-declared inside an island doesn't change a variable built from it at `:root`, so the island has to re-declare those derived variables too (the generator does this).
- **Unstyled `<button>` text is black in Chrome.** A base `:where(button){color:inherit}` fixed dark-on-dark chips.
- **Wait for the state you assert, not the first element.** For example, wait until there are at least 4 cards, not until 1 card exists.
- **Serve `.mjs` as JavaScript** in any local test server, or module imports fail silently.
- **A 403 or bot wall means stop.** Use the official page, an API or public knowledge, and say which one you used.
- **A brand color that flips in light theme flips its text too.** Mint is bright in dark theme and deep green in light. Text on a mint fill needs dark ink in dark theme and white in light (step dots, pressed chips, the Ride the chart hold button, the mascot pick). The contrast audit caught all four.
- **Canvas games don't inherit the theme.** Keep the playfield dark in both themes and draw the HUD on the canvas, so light theme never breaks the art.
- **Draw game items as shapes, not emoji.** Headless Chrome and some Android phones lack color emoji, so emoji items render as blank circles. Vector shapes look the same everywhere.
- **Feed games real data and reveal it at the end.** Ride the chart uses real closes and names the ticker, dates and source on the end screen. That is more honest, and the reveal moment is fun.
- **A listener added during an event doesn't fire for that event.** The first tap on a canvas starts the engine, and the next press is the first hold. Design the Start step around that.
- **Re-render guards for forms.** Async data that triggers a re-render wipes half-typed input. Skip the re-render while a form is being edited (`lfTyping()`).
- **Job help means links, not listings.** Build search URLs from a clean title plus the user's location. Say plainly that the app doesn't list, rank or vet jobs.
- **CI smoke can fail on data the bots just pushed.** Re-run once before debugging. If it passes locally on the same tree and on a re-run, it's a flake, not a code bug.

## Higgsfield art notes

- Characters: `nano_banana_2_1` (about 1.5 credits). Pass the earlier image as `image_references` to keep the character the same across expression sheets.
- Scenes: `gpt_image_2_6` (about 0.75 credits).
- Short loops: `seedance_2_5` in `omni_reference` mode, with the same image as `start_image` and `end_image`, at 480p, 4 s and no audio. That costs 12 credits and gives a clean loop. Transcode it to 360px H.264 (30–70 KB).
- Price with `get_cost` first, and keep at least 50 credits in reserve.
