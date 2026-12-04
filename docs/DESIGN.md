# Questpenny design system

The tokens live in `styles.css` under "R11 brand". Brand rules and the naming checks are in `docs/BRAND.md`.

## Tokens

| Token | Value | Use |
|---|---|---|
| `--brand-gold` | warm gold | XP, wins, highlights, the Q coin |
| `--brand-mint` | mint green | progress, success, primary actions |
| `--brand-violet` | violet | Nova, calm, Academy and break surfaces |
| `--brand-ink` | near black | backgrounds |
| `--text-2xs` to `--text-3xl` | type scale | 2xs/xs for labels, sm for body, 2xl for page titles, 3xl for result numbers |
| `--radius-lg` | large radius | heroes and sheets; cards use 16 to 18 px |

## Motion spec

| Token | Duration | Use |
|---|---|---|
| `--dur-1` | 120 ms | press feedback, hover colour |
| `--dur-2` | 200 ms | buttons, chips, small lifts |
| `--dur-3` | 320 ms | card entrances, sheet content steps |
| `--dur-4` | 520 ms | celebrations, progress bars, rings |

- **Easing:** `--ease-out` for entrances, `--ease-spring` for pops and presses, and `--ease-in-out` for the breathing orb and loops.
- **Entrances:** cards fade up 8 px in a stagger, `animation-delay: calc(var(--i) * 30–60ms)`. A lesson or game step slides in 14 px from the right.
- **Feedback:** a correct answer pops (scale 0.7 → 1 on a spring). A wrong answer shakes for 360 ms. Presses scale to 0.96–0.98.
- **Haptics:** `haptic(n)` vibrates where supported. Use 4–8 ms for a tap, `[10,20,10]` for success and 18–20 ms for a miss.
- **Video loops:** Higgsfield Seedance loops (academy, break, coin, Nova celebrate) are muted, `playsinline`, and stay under 100 KB each as webm, with an mp4 fallback. Each loop has a poster still.
- **Reduced motion:** every R11 animation has a `prefers-reduced-motion: reduce` override. Videos are swapped for still images, the breathing orb only changes colour, and the runner game slows down and drops its parallax and particles. The in-app Motion switch (`gd.motion`) does the same.

## Components

| Component | Purpose |
|---|---|
| `ac-*` | Academy (hero, course cards with rings, badge shelf) |
| `lp-*` | lesson player |
| `cx-*` | trade coach (idea cards, confidence meter, checklist, journal) |
| `bk-*` / `br-*` / `rn-*` / `so-*` / `sc-*` / `hl-*` | break mode and its games |
| `qs-*` | Home quick starts |
| `skel` | skeleton loaders |
| `empty-state` | friendly empty screens |

## Performance budget

| Metric | Budget |
|---|---|
| Lighthouse mobile accessibility | 100 |
| Lighthouse best practices | ≥ 95 |
| Desktop performance | ≥ 85 |
| CLS | < 0.05 |
| TBT | < 100 ms |
| A single image on first paint | ≤ 60 KB (hero art is webp, and quick-start art uses 480-wide `-sm` versions) |
| A single video loop | ≤ 150 KB (tested in `tests/r11-polish.test.mjs`) |

The 700 KB coin journal (`data/meme-journal.jsonl`) is no longer fetched on Home. It loads when the desk needs it, or in idle time after 15 s.

### Measured on 2026-12-03

Lighthouse 12 on the local static server (no gzip), 2026-12-03:

| Form factor | Performance | Accessibility | Best practices | FCP | LCP | TBT | CLS |
|---|---|---|---|---|---|---|---|
| Mobile (simulated slow 4G) | 60 | 100 | 96 | 6.3 s | 13.5 s | 30 ms | 0 |
| Desktop | 85 | 100 | 96 | 0.9 s | 2.5 s | 0 ms | 0.003 |

Mobile performance is held back by live data files: `bets.json` is about 420 KB and the Kalshi snapshot about 180 KB, and both load on start. app.js is about 300 KB uncompressed. Next steps: a slim `bets-summary.json` for Home, and splitting app.js by tab.
