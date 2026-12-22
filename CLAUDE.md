# CLAUDE.md — Esportra-Air

## gstack

Use the `/browse` skill from gstack for all web browsing. Never use `mcp__claude-in-chrome__*` tools.

## Read first

`docs/PRODUCT.md` is the agreed product direction (10 November 2026): purpose, decisions, experience, architecture and build stages. Follow it. If a request conflicts with it, raise the conflict instead of quietly drifting back to the retired direction.

Esportra Air connects Esportra tournament data and live game data to broadcast graphics. It is **not** a switcher: it never composites, encodes, streams or records. It installs its own scenes/sources in OBS and reads on-air status; it switches scenes only through the opt-in "Autopilot switches Air's scenes" (17 Dec, see `docs/facts/obs-and-output.md`), Air's three scenes only.

## Repository today

```
Esportra-Air/
├── docs/PRODUCT.md              ← agreed direction and stages
├── esportra-valorant-hud/       ← HUD: overlays, core, server, Valorant GEP adapter (kept)
│   ├── overlays/                ← 46 HTML overlays (must keep working unchanged)
│   ├── core/                    ← hud.js client, state defaults, catalog, brand, assets
│   ├── server/server.js         ← current HUD server (protocol the Rust engine must keep)
│   ├── adapters/valorant-gep.js ← GEP → state parser (pure; parity reference for Rust)
│   └── adapters/test-valorant.js ← adapter test (`npm test` in the HUD folder)
├── engine/                      ← Rust graphics engine
├── apps/desktop/                ← Esportra Air (production app)
├── apps/player/                 ← Esportra Player (capture app for player and observer PCs)
├── packages/capture/            ← shared: GEP bridge, ingest client, join protocol, secrets
├── screens/, index.html         ← PRD pictures and the PRD
└── tools/                       ← PRD/UI reference scripts
```

The app:

```
engine/                 Rust workspace: air-state (JSON semantics, merge/diff), air-valorant (parser),
                        air-engine (server binary); fixtures/ golden data recorded from the JS pipeline
apps/desktop/           ow-electron app: src/main (engine supervisor, GEP, OBS, production model),
                        src/renderer (React interface), dev/ (dev host + walkthrough), test/
```

Commands: `cd apps/player && npm test && npm run typecheck && npm run build` (Player app); `cd engine && cargo test --workspace && cargo build --release`; `cd apps/desktop && npm test && npm run typecheck && npm run build`. Re-record fixtures after changing the JS parser: `node engine/fixtures/record.cjs`. Overlay parity: `node engine/tools/overlay-parity.cjs`. Full journey: `node apps/desktop/dev/host.ts` then `node apps/desktop/dev/walkthrough.cjs <dir>`.

## Running the current HUD

```bash
cd esportra-valorant-hud
npm install
node server/server.js
```

Overlays: `http://localhost:5300/overlays/<name>.html?match=CODE`. WebSocket `ws://host:5300/ws?match=CODE&role=overlay|control|ingest&key=…`. Writes require the key passed at startup.

## Key conventions

- **One shared state object per match room.** Clients receive `snapshot`, then RFC 7386 merge `patch` messages with an incrementing `v`; a gap triggers `resync`. Overlays acknowledge with `rendered`.
- **Overlays are plain HTML/JS/CSS**, no build step. `update(state)` redraws, `tick(state)` runs 10×/s, animations fire on state deltas.
- **Art assets** (agents, abilities, weapons, maps) are downloaded once from `media.valorant-api.com` into `<engine data>/art/` by Air (`apps/desktop/src/main/art-cache.ts`) and served by the engine at `/art/`; the engine rewrites `core/catalog.js` to point there. Only pictures are fetched.
- **Game capture starts only after explicit user consent.** Never auto-start it.
- **Local mode never sends game data off the local network.** Remote mode is opt-in with its own consent.

## Known facts

Detail lives in `docs/facts/`. Before changing an area, open its file (or grep `docs/facts/` for the feature). Record new facts there, a few lines each, not here.

- `docs/facts/history-superseded.md` — Superseded rows and fix rounds: Menu, events and the match; OBS names and Go live; Producer fixes; Producer fixes, second round; Producer fixes, third round; Graphics studio and lists; Proof-pass fixes
- `docs/facts/battle-royale-pubg.md` — Battle royale and PUBG MOBILE: `observing`; Battle royale lobbies; Battle royale graphics; PUBG MOBILE live data; Lobby show: more graphics, moments, Rundown and autopilot; PUBG MOBILE preparation; Day standings; Battle royale HUD templates; PUBG MOBILE broadcast walk
- `docs/facts/esportra.md` — Esportra integration: Esportra end to end; Esportra stage read; Access requests
- `docs/facts/player-pcs-and-valorant.md` — Player PCs, Overwolf and Valorant data: Spike planted; Per-player health/abilities; Overwolf; Player PCs; `adapters/test-valorant.js`
- `docs/facts/obs-and-output.md` — OBS, vMix, going live and outputs: Output aliases; Rehearsal; Restarts and reconnects; Show screen, five-item menu, New show and Go live; Autopilot switches Air's scenes; OBS Standard template, game picture and Tidy up; Live, keys and the manual; vMix; Graphics on the local network
- `docs/facts/graphics.md` — Graphics, HUD, looks and templates: HUD stage; Graphics control and Companion; Teams/Players; Look; Scorebug and over-the-game graphics; Templates and brand kit; Your graphics; Match setup, Live data, HUD library and Graphics studio; Veto panel, two-way veto and flicker; Every screen in fine layers; Layers panel; Game packs; Change picture
- `docs/facts/show-flow-and-data.md` — Events, matches, run sheet, teams and saves: Legacy app; Events; First run and game; Switching match; Next game and one show per game; Rundown; Navigation and on-air edits; Structure and guards; Control panel, map records, post-game, timeout, sponsor spaces; Data safety; Run sheet and match states; Full-screen looks

## App look (2 Dec)

The app UI is Inter (variable, 500–700; `src/renderer/fonts/`, OFL) with JetBrains Mono for timers, codes, UIDs and addresses; HUD overlays keep their own fonts. One control language (end of `styles.css`): ON/selected/enabled is accent-filled with a tick or right-hand knob, OFF is a plain outline, disabled is 40%; use `aria-pressed` (toggle), `role="radio"`/`aria-checked` (radio group), `aria-selected` (tab) or `Switch` (`role="switch"`), never two on one element. Longer explanations go behind `components/Help.tsx` (the "?" popover); a panel keeps one short line and errors stay visible. The Rundown row is thumbnail, name, trigger chip, `Switch`; click the thumbnail for the preview, the chevron for Edit rule, move, Browser source and Remove.

## Locked decisions

See the decision table in `docs/PRODUCT.md`. In short: one ow-electron app plus a separate Rust graphics engine; Valorant only behind a game-module seam; Esportra tournaments plus quick match; no Air pages on the Esportra website; local and remote transport; stage rail Match → Check → Live.

## Verification

- Local tests do not certify OBS, GEP, live game or deployment behaviour. Say which checks ran and which need the user's Windows machine.

## Reference material

`Reference data/` (gitignored) contains the Spectra broadcast system. Do not modify it.

<!-- BEGIN AWS Agent Toolkit rules -->
# AWS Guidance Rules

This document provides instructions for Claude agents working with AWS services. Here are the key directives:

**Primary Principles:**
- Project instructions override AWS rules
- Prefer AWS MCP Server for sandboxed execution and audit logging
- Always search AWS documentation first via `aws___search_documentation` with topic `agent_skills`, even when confident in your knowledge

**Verification Requirements:**
- Confirm specific AWS details against documentation rather than assuming
- Check all result pages and regions before reporting totals or non-existence
- Reference live deployments, not stored versions or descriptions
- Read error records completely before interpreting them
- When fields indicate results (error counters, null values, state), name the exact field value and source record

**Infrastructure & Safety:**
- Use infrastructure-as-code (CDK/CloudFormation) over direct CLI commands
- Follow AWS Well-Architected Framework principles
- Use hyphens instead of em dashes in resource names
- For secrets/credentials, load the `aws-secrets-manager` skill first and use `{{resolve:secretsmanager:secret-id:SecretString:json-key}}` with `asm-exec` rather than direct API calls

**Investigation Standards:**
- List potential locations (S3, databases, log groups) before concluding resources don't exist
- Don't assume records are missing from metadata without comprehensive searching
- Treat tool errors (expired credentials, AccessDenied) as blocking evidence; don't override with alternative checks
<!-- END AWS Agent Toolkit rules -->
