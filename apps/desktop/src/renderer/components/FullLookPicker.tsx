// The look of a show's full screens (17 Dec): the game's own identity, Esportra's stage look, or the current one.
// One picker for both games: a Valorant show keeps it on its match, a PUBG MOBILE show on its lobby. The in-game
// HUD never changes with it. Used in Rundown, Live's selected graphic, the HUD library's pack windows and the PUBG
// MOBILE Event theme.
import type { Lobby, Snapshot } from '../../shared/api.ts';
import { gameOf } from '../../shared/games.ts';
import { FULL_LOOKS, FULL_LOOK_NAME, fullLookOf, type FullLook } from '../../shared/look.ts';
import { air } from '../bridge.ts';
import type { Run } from '../App.tsx';
import { Help } from './Help.tsx';

/** The look the open show's full screens use, and what to call to change it (null when no show is open). */
export function showFullLook(s: Snapshot): { look: FullLook; lobby: boolean; set: (l: FullLook) => Promise<Snapshot> } | null {
  const lobbyGame = gameOf(s.setup.game)?.shape === 'lobby';
  if (lobbyGame) {
    const l = s.lobbies.find((x) => x.id === s.selectedLobbyId);
    return l ? lobbyLook(l) : null;
  }
  const m = s.match;
  return m ? { look: fullLookOf(m), lobby: false, set: (v) => air.updateMatch(m.id, { fullLook: v }) } : null;
}

const WHAT: Record<FullLook, string> = {
  game: 'The game’s own colours, type and full-colour game art.',
  esportra: 'Esportra’s stage black and rose light over graded game art.',
  classic: 'The full screens as they were before.',
};

const lobbyLook = (l: Lobby) => ({ look: fullLookOf(l.look), lobby: true, set: (v: FullLook) => air.lobbyLook(l.id, { full: v }) });

/** The picker for the open show (`s`), or for one lobby (`lobby`, e.g. its Rundown). */
export function FullLookPicker({ s, lobby, run, label = 'Look of the full screens' }: { s?: Snapshot; lobby?: Lobby; run: Run; label?: string }) {
  const cur = lobby ? lobbyLook(lobby) : s ? showFullLook(s) : null;
  if (!cur) return null;
  return (
    <div className="hud-adjust-body full-look">
      <span className="t-sm row-gap">{label}<Help label="Full-screen looks">
        {WHAT.game} {WHAT.esportra} {WHAT.classic} The in-game HUD keeps its own look.
        {cur.lobby ? ' The PUBG MOBILE kit asks for its art unchanged; the Esportra look grades it, so check it with the PUBG MOBILE Esports team before a licensed show.' : ' The Game look uses VALORANT’s red and navy with full-colour map and agent art; no Riot logo is drawn. The overlay bar versions keep their own look.'}
      </Help></span>
      <span className="rb-chips" role="radiogroup" aria-label={label}>
        {FULL_LOOKS.map((v) => (
          <button key={v} type="button" role="radio" aria-checked={cur.look === v} title={WHAT[v]} className="rb-chip" onClick={() => { if (cur.look !== v) void run(() => cur.set(v)); }}>{FULL_LOOK_NAME[v]}</button>
        ))}
      </span>
    </div>
  );
}
