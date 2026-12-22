# Player PCs, Overwolf and Valorant data

Moved verbatim from CLAUDE.md "Known facts" (22 Dec). Add new facts here, not in CLAUDE.md.

## Spike planted

Inferred from the +300 credit change in `valorant-gep.js` (applied), plus `planted_location` at round end

## Per-player health/abilities

Only from player-PC capture (GEP `me` is local-player only)

## Overwolf

Developer account exists; app not yet approved. GEP in production depends on approval

## Player PCs

Send only their own `me` data and heartbeats; the engine keeps only `health`, `abilities` and `player_id` from a player PC and drops everything else (`join.rs` `admit`, `PLAYER_KEYS`), because the parser applies any key whatever its category. Player data counts only from the current round's start (`coverage.rs`); a player PC re-sends its full `me` every 2 s, so a seat is known again within 2 s of a new round. Each joined PC reports the `playerId` it sends; Devices (`src/shared/devices.ts` `devicesView`) seats it by that id against the game's players (`puuid`), with freshness from `captureCoverage.lastSeenAt` (live under 10 s). Before the game lists its players there are no seats and no player names: Devices, Overview and Live show detected PCs (`devicesView().pcs`: PC name, address, ready once Valorant has said which player it is), and each PC pairs with its seat by itself when the game lists its players (`seat`, Paired with <name>). The first two on-air talent with a camera fill `ESPORTRA · Desk camera 1/2` at install (camera link as an Air-owned browser source, or the crew's OBS source). A player PC stays at Waiting (`WAITING_FOR_PLAYER` in `packages/capture/src/gep.ts`) until it knows its player id, and holds its data until then: Riot's `me.player_id` decides, with the scoreboard/roster line marked `is_local`/`local` as the backup (`localPlayer`; player PCs request `me` and `match_info`, and `match_info` never leaves the PC). ow-electron sends info updates and game events flat (`{gameId, feature, key, value}`, as Spectra's client reads them); the bridge turns flat game events into `{events:[{name,data}]}` and passes each kill once (Valorant reports a kill both as an info update and as a game event). GEP is enabled while Overwolf announces the game (`game-detected`), but no features are requested and nothing is forwarded before consent; until then the PC shows `GAME_OPEN`. One game data source per match (14 Nov): match data from an observer PC (`peer:<id>`) or this PC's own capture (`this-pc`) goes through `DataSources` (`engine/.../sources.rs`, used by `Room::ingest`); the first sender is the source, any other full-data sender is held back (never parsed, so a second observer cannot count every kill twice), a standby takes over after the source is quiet for 5 s (new baseline), a source that disconnects is released at once so its reconnect (new peer id) or the next sender takes over without the 5 s wait (`DataSources::release`, called when a joined PC's socket closes), and the producer can switch (`GET/POST /api/<code>/data-sources`, `joinUseSource`, Devices › Use for game data; `devicesView` `observers[].data`, `thisPc`). Player PCs are not sources. Observers in the lobby (14 Nov fix): agent select's roster can list other observers; a roster line without a team is never seated, and the in-game scoreboard reclaims a seat held by someone never on it (`confirmed` in both parsers, fixture `spectators`). Before, extra observers took player seats and the HUD stayed (partly) empty until they rejoined. `test/data-robustness.test.ts` feeds 6000 seeded messy messages through the real engine and checks the room stays well formed and the HUD draws without errors. Joining is local-network only (plain WebSocket, join code in the address); the internet relay is parked. Record game data (15 Nov): the Player app's switch writes every raw Valorant message, as Overwolf gave it, to `Documents/Esportra Player recordings/*.ndjson` on that PC only (`packages/capture/src/recorder.ts`, the bridge's `tap`, only while capture has consent); it stops 10 s after the map ends, after 3 h or at 50 MB. Overwolf's roster lines have no team and no observer flag (dev.overwolf.com, read 15 Nov); Devices shows who the game-data observer is watching. `test/player-pc.test.ts` runs the real Player app as a player PC against a real engine: consent, own-data-only, stripping match data, heartbeats seating it, an engine crash with queued data resent, and the wrong-code limit

## `adapters/test-valorant.js`

Passes (fixed 14 Nov): it now sends player-PC data from UUID player ids, as Riot uses, and expects GEP's true/false abilities as availability, not charge counts (`player-coverage.js`)

