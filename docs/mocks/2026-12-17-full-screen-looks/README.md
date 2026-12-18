# Full-screen looks: approved mocks (17–18 Dec 2026)

These are the HTML mocks that the Game look and the Esportra look in `esportra-valorant-hud/core/br-im.*` and `val-im.*` were built from.

| Folder | What |
|---|---|
| `game-look/` | **Approved.** Each game's own identity. PUBG MOBILE: Esports yellow `#FFB60E` and full-colour kit art. VALORANT: `#FF4655`, `#0F1923`, `#ECE8E1` and full-colour map and agent art. |
| `esportra-look/` | **Approved.** The same frames with game art graded into Esportra's colours (stage black, ink and rose light). |
| `round-1-flat-rejected/` | The first, flat black-and-white round. The producer rejected it as generic. Kept for the record. |

Each look has 8 hero frames: VALORANT Starting soon, Map veto, Map result and Agent select, and PUBG MOBILE Starting soon, WWCD, Match MVP and Overall standings.

## What is deliberately not here

**This repository is public**, so nothing licensed or third-party is committed:
- **PUBG MOBILE partner kit art** (characters, scenes, logos): licensed, never in git. `kit/KIT.md` lists the file names each slot expects.
- **VALORANT art** (map splashes, agent portraits): Riot's. The mocks expect it in `art/`. Air downloads the same art at runtime from `media.valorant-api.com`.
- **Fonts:** take them from `esportra-valorant-hud/core/fonts/` and put them in `fonts/`.
- **Rendered boards, PNGs and clips:** they contain kit and Riot art, so the producer was given them directly.

## Re-render

1. Put the fonts in `fonts/`, the VALORANT art in `art/` and the kit picks in `kit/` (names in `kit/KIT.md`).
2. Serve the folder: `python3 -m http.server 5392`.
3. Shoot the stills with `node shoot.cjs [names]` and the clips with `node rec.cjs <name> <seconds>`. Both need Playwright.
