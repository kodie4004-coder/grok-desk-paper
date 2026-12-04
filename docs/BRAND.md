# Questpenny brand

**Name:** Questpenny. **Tagline:** Learn money. Play smart. Paper only.
**Guide:** Nova, the orb money manager, keeps its name.

## Why Questpenny
- **Quest** is the fun, educational half: lessons, streaks, XP, badges, mini games and a path you climb.
- **Penny** is the money half, and it's humble and friendly. It fits a whole-life money hub for everyone, not only traders.
- It's one invented word, so it is distinctive, and no product uses it today.
- The mark is a gold coin shaped like a Q. Its tail is a mint trail that climbs to a flag.

## Shortlist and checks (Dec 3, 2026)
This is a first knockout search, not legal clearance. Before Questpenny is monetized or filed, have a trademark attorney run a full clearance search and file in IC 009, 036 and 041.

Sources for each column:
- `.com`: Verisign RDAP (`rdap.verisign.com`). 404 means unregistered.
- `.app`: Google Registry RDAP (`pubapi.registry.google`).
- USPTO: the tmsearch.uspto.gov API, checking live marks (exact and similar) in IC 009/036/041/042.
- App Store: iTunes Search API, US store.
- Google Play: US search results page.

| Name | .com | .app | USPTO, exact live mark | Close live marks in finance (IC 036) | App Store / Play exact name | Verdict |
|---|---|---|---|---|---|---|
| **Questpenny** | free | free | none | none with QUEST + PENNY. PENNY alone is used by credit unions and small marks (First Service CU "PENNY", "Everyday Penny"); "penny" is a weak, descriptive element | none / none | **Picked.** Lowest conflict, fits learn + play |
| Wealthwren | free | free | none | WREN (Gateway Wren LLC; Wren US Holdings) | none / none | Dropped. "Neat Wren Money" is a live budgeting app |
| Kitepenny | free | free | none | KITE (Kite Realty, Kite Equity) | none / none | Dropped. "Kite" is a live stablecoin finance app |
| Otterpenny | free | free | none | RICH OTTER (an investing app); Navy Federal's "Sammie the Sea Otter" savings mascot | none / none | Dropped. Otter is already used for youth savings |
| Novapenny | free | free | none | 4+ live plain NOVA marks in IC 036 | none / none | Dropped. Crowded |
| Ploutly | free | free | none | PA PLOUTUS ADVISORS | none / none | Dropped. Hard to say and spell |
| Centlark | free | free | none | LARK (Scion Group) | none / none | Dropped. Weak meaning |
| Moneygrove | taken | free | none | none | **"Moneygrove" exists** on both stores | Dropped. Collision |

About 150 other candidates were rejected on `.com` alone, including Fernwise, Pennypath, Moneyloop, Lumenwise and Moneylark. The raw RDAP and USPTO output is kept on the build box under `/workspace/redesign/naming/`.

**Nova:** there are several live NOVA marks in IC 036. As a feature or mascot name inside the app the risk is low, but don't use "Nova" as a standalone product name.

## What stayed the same
- The repo name and URL, so Kodie's phone link keeps working: `kodie4004-coder.github.io/grok-desk-paper/`.
- Internal keys: `gd.*` localStorage, the `grokdesk` IndexedDB, the `grokdesk-vNN` service worker cache, and the `grok-desk-nova` Worker. Renaming them would wipe saved data or break the deployed Worker.

## Visual system
- **Colors:**
  - ink `#07090C`;
  - mint `#3DFF9A` (growth);
  - gold `#FFD56A` (the penny);
  - violet `#A78BFA` (Nova);
  - coral `#FF6B7D` (risk only).
- **Tokens:** they live at the end of `styles.css`:
  - motion durations `--dur-1..4` (120/200/320/520 ms);
  - easings `--ease-out` and `--ease-spring`;
  - type scale `--text-2xs..3xl`;
  - radii and glow shadows.
  Reduced motion turns every transition off.
- **Art:** made with Higgsfield.
  - App icon: GPT Image 2.6, high quality.
  - Flat mark (`icons/icon.svg`): Recraft V4.1 vector.
  - Nova moods, academy, coach and break heroes, game covers and badges: Nano Banana 2.
  - Motion loops: Seedance 2.5.
