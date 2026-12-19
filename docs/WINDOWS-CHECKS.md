# Windows checks before a pitch

Local tests and the walkthrough run in a Linux sandbox with a stand-in OBS and a recorded game. They do not prove the real thing.

Go through this list once on a Windows PC with OBS 30 or later, Overwolf and Valorant. Tick each line, and note anything that differs from what it says.

## Get the build

- [ ] The `Air (Windows)` workflow on GitHub is green for the commit you test.
- [ ] Download the `esportra-air-windows` artifact. It has the Air installer, the Player installer and `air-engine.exe`.
- [ ] Install Air. It opens on first run: one plain column, no pictures (welcome, account, game, setup, Connect OBS).

## First run and sign-in

- [ ] Sign in with an Esportra staging account. Air goes on to the game step.
- [ ] Start first run again (Settings) and choose Continue as guest instead. Signing in later from Settings works.

## OBS

- [ ] Connect OBS (Tools › WebSocket Server Settings: enable it, and copy the port and password into Air).
- [ ] Go live sheet › OBS, step 2: **Pick your game picture** lists the capture inputs you already have in OBS in four groups (Game, Window, Display, Capture card or camera). Check that each kind you own appears under the right group (`game_capture`, `window_capture`, `monitor_capture`, `dshow_input`).
- [ ] Step 3 **Set up OBS** creates exactly three scenes: `ESPORTRA · Live` (your game picture at the bottom, fitted to 1920×1080, then the in-game HUD, then the graphics over the game), `ESPORTRA · Full screen` and `ESPORTRA · Break`. The chip reads 3 scenes ready. Your capture input is not renamed, edited or removed.
- [ ] With nothing picked the scenes are still built and the chip says Pick your game capture. Delete the picked input in OBS: Air says it is gone and keeps the rest.
- [ ] More › OBS and vMix › **Tidy up** (try it on an OBS that has scenes from an older Air: Gameplay, Desk, Replay, Break windows, Desk cameras): it lists them with a count, asks first, and removes only those. Your own scenes and a scene holding your own source stay.
- [ ] Switch scenes in OBS yourself. Air shows which scene is on air and switches one itself only with "Autopilot switches Air's scenes" on.
- [ ] Turn on "Autopilot switches Air's scenes" (Go live sheet › OBS), run a rehearsal-free test show with autopilot: a full screen cuts to ESPORTRA · Full screen and back to ESPORTRA · Live after its hold; Starting soon cuts to ESPORTRA · Break. Cut to one of your own scenes first: autopilot must leave it alone. (Real OBS 28+ on Windows, not yet checked.)

## Game data (Overwolf and Valorant)

- [ ] Start capture: the consent notice comes first, and nothing is read before you accept it.
- [ ] Join a Valorant custom game as observer. Scores, rounds, sides, credits and the spike reach the HUD.
- [ ] Start Valorant **before** accepting consent, then accept. Note whether game data starts without restarting Valorant.
- [ ] Player PCs: install Esportra Player on one PC, join with the code, and check that it is seated by its player and that health and abilities show for that player.
- [ ] Two observers join the same match: only one sends game data, and kills are not counted twice. Devices › Use for game data switches to the other.
- [ ] Player app: tick Record game data on this PC. A file appears in `Documents\Esportra Player recordings` and recording stops about 10 s after the map ends.

## Graphics on air

- [ ] The scorebug's window sits over the game's own round timer. If it doesn't, make a HUD template, choose the Scorebug part and adjust Timer window with Backdrop › Your picture set to a screenshot of your game. Note the numbers that fit.
- [ ] Plant the spike: the game blanks its timer and the window shows the spike and its countdown.
- [ ] Take a full-screen graphic, then the same graphic over the game, from Live with Cued and Take.
- [ ] Rundown autopilot: halftime and the map end put up their graphics by themselves.
- [ ] Templates: a template on a Rundown row shows on air. A HUD template's entrances play when the scoreboard or a banner appears.
- [ ] Break: the classic look, then the frame look. (Break windows and the Desk scene are no longer built by Air since 3 Dec; the Break frame's two see-through windows and Desk are the crew's own sources in OBS.) Desk graphic with a template, in a browser source.
- [ ] The brand kit: change Attack and Defence and see the scorebug's sides follow.

## Esportra match

Uses Esportra staging (`https://api-staging.esportra.com`), which has the live veto route since 15 Nov (esportra-backend PR #6).

- [ ] Events › an Esportra tournament › Use this match. Both lineups arrive; players with a verified Riot ID are seated before the game lists them.
- [ ] Run the veto on the Esportra website. Each ban and pick shows in Map veto within about 2 s, with whose turn it is and the countdown.
- [ ] Reset the veto on the website. Air empties the veto and the series.
- [ ] Enter a veto step in Air (Match data › Maps and veto). Esportra stops changing the veto until you press Follow Esportra again.
- [ ] Unplug the network during the veto. The last veto stays, and Air says Esportra cannot be reached. Plug it back in: it follows again.
- [ ] A map is counted. Live › Results to Esportra shows the result; Apply or Reject works when your account can review results.

## Match data

- [ ] Maps and veto by hand: best of, pool, picks with sides, undo. The on-air preview follows.
- [ ] Players prep, Event data (standings, bracket, ticker) and Show text (Starting soon / Break / Ending, countdown) reach their graphics.
- [ ] Overview names graphics in the show that are missing their data.

## Live control panel

- [ ] Series − / + changes the series on air.
- [ ] Close map keeps the map's record. With map 2 live, pick map 1's record: Map result (A) and Map breakdown (N) show map 1.
- [ ] Player of the map and Matchup: pick players and tick stats; the graphic follows.
- [ ] Champion (J) after the series.
- [ ] **Go live:** the top-bar button opens one sheet. Nothing starts until you switch Allow on for game data and press Start show (a PUBG MOBILE show also needs the observer PC address there); it never streams, records or switches a scene. Stop show stops game data.
- [ ] **Next map:** when a map ends, Live shows Next map (the map from the veto). Pressing it takes any full-screen graphic off; the map's record and the series stay.
- [ ] **Next match:** when the series is won, Live shows Next match (the event's next scheduled match). While game data runs it says Stop game data first; after stopping, it selects the match and the first match keeps its records.
- [ ] **A Valorant show and a PUBG MOBILE show on the same day:** Shows lists both with their game chip. Opening the other game's show switches the game when nothing is live, and says Stop game data first when something is. Going back lands on the match or lobby you left.

## Timeout and sponsor spaces

- [ ] Leave a buy phase running past 40 s: Live suggests a timeout. Call one for a team: the bar shows above the buy-phase table, with the team, the score and a 60 s countdown.
- [ ] Give a sponsor the map veto, victory and timeout spaces: Presented by shows on Map veto, Map result, Champion and the timeout bar.
- [ ] The rotator still rotates only sponsors that have the rotator space.

## Older saves

- [ ] Open a match saved before 16 November whose Rundown had Victory · Map, Breakdown, Team performance or Victory · Series. The rows now show Map result, Map breakdown or Champion, with no duplicate rows, and autopilot still puts them up.
- [ ] Rebuild the OBS scenes for that match: nothing is missing, and your game picture pick is kept.

## Safety

- [ ] Close Air while the HUD is on air and choose to keep graphics on air. The HUD keeps updating. Reopen Air: it reattaches with nothing changing on air.
- [ ] End the engine (Task Manager). Air restarts it and the match resumes with the same score.

## Control

- [ ] Keys over the game: with Valorant focused, F-keys and Ctrl/Alt keys still work, and keys another app holds show as taken.
- [ ] Stream Deck / Companion: add the Esportra Air module (`packages/companion-module`), connect with the key, put Map result up from a button.

## Other software (optional)

- [ ] vMix: follow the vMix steps in the Go live sheet: add four Web Browser inputs, copy each address, pair them. Check that the background is see-through.

## Battle royale broadcast (PUBG MOBILE)

Needs a licensed tournament with PCOB (PUBG MOBILE's PC observer client), OBS and/or vMix. Use made-up or permitted team data. Tick in show order.

**How PCOB reaches Air:**
- **Turn the API on:** in the PCOB client, click **API Enable** before the game. PCOB then serves its data at `http://<observer PC address>:10086`.
- **Connect Air:** in the Go live sheet, type the observer PC's address (`127.0.0.1` if Air runs on the same PC), switch **Allow** on and press **Start show**. PUBG MOBILE cannot start a show without the observer PC address. Air reads the data itself; nothing is installed on the observer PC.
- **Network:** both PCs must be on the same network, and the observer PC's Windows Firewall must let port 10086 through.

### Link and recording
- [ ] **Connect:** Game data shows Connected. With Allow off nothing is read.
- [ ] **Record:** switch on **Record game data** and keep it on for the whole first show. The file is in `Documents/Esportra Air recordings/`. Send it back; it settles the open PCOB questions.

### Preparation
- [ ] **Add teams:** Quick team (one team with five rows of name, UID and role) and Add from a list (a .txt with the team at the left margin and its players indented, `name, UID, role`). The spreadsheet import is gone. Logos and photos are set in Teams/Players, which shows the UIDs.
- [ ] **Next match and Close day:** on Live, Confirm arms the next match by itself. After a Disarm, **Next match** on the match strip arms the next scheduled match of the day, and only that one. While a match waits for Confirm it is shown but cannot be pressed. **Close day** on the strip opens the day's summary.
- [ ] **Format:** generate the matches over the days with your points table. Readiness shows nothing under Needs you.
- [ ] **Roster check:** in a scrim game, Live › Game data reads "N of M players placed by UID". Fix the rest with Use this UID.
- [ ] **Esportra (optional):** Use a stage from Esportra brings the groups, schedule and points table. Teams arrive without UIDs; add them.

### Outputs
- [ ] **OBS on this PC:** Set up OBS builds `ESPORTRA · Live`, `Full screen` and `Break` (the same three for every game); the game picture you picked sits at the bottom of Live. The HUD and graphics are sharp at 1920×1080 with a see-through background. Air refuses to build while OBS is streaming or recording.
- [ ] **OBS or vMix on another PC:** in Settings › Graphics, turn on **Let other PCs on this network load the graphics**.
  - Windows may ask once to allow `air-engine` on private networks; allow it.
  - The pages load on the other PC.
  - From the other PC, anything other than the pages is refused.
- [ ] **vMix:**
  - Add one Web Browser input per page Air lists.
  - Connect (Live › Sources), pair each input, and check its name becomes `ESPORTRA · …` with the `·` intact.
  - Reload works.
  - Changing lobby re-points the inputs, including one that is on air.
  - Air never cuts or switches anything.
- [ ] **HUD library:** pick Pro Rail, Broadcast Grid or Strip. It sits clear of the game's minimap and compass, and the brand colours show.

### Match by match
- [ ] **Start day:** the checklist is clear, and the first match is armed.
- [ ] **Live match:** the HUD updates within about 2 seconds of the game. Moments show once each (First blood, Team eliminated, Final teams).
- [ ] **Game end:** the match lands as **provisional** with checks: each place once, team kills equal player kills, any team to type.
  - Compare the places with the game's own result screen (key `E` in PCOB).
  - Press Update from game if the end-of-game stats are late.
- [ ] **Confirm (Ctrl+Enter):** the standings update and the next match is armed.
- [ ] **Remake:** works on a restarted game. **End match:** works when PCOB stops sending.
- [ ] **No data warning:** if PCOB stops, "No data for 10 s" shows and the match stays live.

### End of day and recovery
- [ ] **Close day:** the summary is right and prints. Day N standings goes on air. Save event file.
- [ ] **Crash:** close Air in the middle of a match and reopen it. It offers "Resume Match N", and moments already shown don't repeat.
- [ ] **Another PC:** open the event file there and continue the next day. The standings are the same.

### First licensed show: what to note
For each of these, note what you see, or send the recording:
- whether the game ID changes on a remake;
- what the winner time reads before a winner;
- whether team names come with the data;
- whether the kill feed covers the whole game;
- whether the winner gets rank 1;
- what PCOB shows after the game;
- whether players appear before the plane;
- whether the end-of-game stats arrive late.

`docs/games/pcob-first-show.md` has the details.

## Report back

For each line that fails: what you did, what you saw, and a screenshot.
- **Game-data problems:** a recording helps most, from the Player app (Valorant) or Air's Record game data (PUBG MOBILE).
- **Lost data:** send the files in Air's `backups` folder.
