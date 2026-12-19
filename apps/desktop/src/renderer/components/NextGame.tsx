// Live › Next (3 Dec redesign S6, approved mock 07): after a map ends, Next map; after the series is won, Next match
// (the next scheduled match of the event). Nothing is lost: the map records, series and results stay with their match.
import type { Snapshot } from '../../shared/api.ts';
import { air } from '../bridge.ts';
import type { Run } from '../App.tsx';

const when = (iso?: string | null) => (iso ? new Date(iso).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : '');

export function NextGameCard({ s, run }: { s: Snapshot; run: Run }) {
  const n = s.nextGame, m = s.match;
  if (!n || !m) return null;
  const kept = (s.mapRecords?.maps ?? []).filter((x) => x.winner >= 0);
  const over = n.kind === 'match';
  const total = over ? kept.length : Math.min(m.bestOf, Math.max(kept.length + 1, 2));
  const chips = Array.from({ length: Math.max(total, kept.length) }, (_, i) => {
    const rec = kept.find((x) => x.map === i + 1);
    return { n: i + 1, rec, next: !over && i === kept.length };
  });
  const nextMatch = n.kind === 'match' ? n.next : null;
  return (
    <section className="card next-game" aria-label="Next" data-kind={n.kind}>
      <span className="cap">{over ? 'Series over' : 'Series goes on'}</span>
      <div className="between">
        <h2 className="title-md">{n.line}</h2>
        {kept.length > 0 && <span className="pill ok">Records kept</span>}
      </div>
      <span className="run-chips" role="list" aria-label="Maps">
        {chips.map((c) => (
          <span key={c.n} role="listitem" className={`run-chip ${c.rec ? 'confirmed' : c.next ? 'provisional' : ''}`}>M{c.n}{c.rec ? ` ✓ ${m.teams[c.rec.winner as 0 | 1]?.tag ?? ''}` : c.next ? ' next' : ''}</span>
        ))}
      </span>
      {n.kind === 'map' ? (
        <button className="btn primary next-go" onClick={() => void run(async () => { await air.nextMap(); })}>
          <span><b>Next map</b><br /><span className="t-xs">Map {n.map}{n.name ? ` · ${n.name}` : ''} · back to the game</span></span><span aria-hidden="true">→</span>
        </button>
      ) : nextMatch ? (
        <>
          <button className="btn primary next-go" disabled={!!n.blocked} aria-describedby={n.blocked ? 'next-why' : undefined} onClick={() => void run(async () => { await air.nextMatch(); })}>
            <span><b>Next match</b><br /><span className="t-xs">{nextMatch.teams[0]} vs {nextMatch.teams[1]}{when(nextMatch.scheduledAt) ? ` · ${when(nextMatch.scheduledAt)}` : ''}</span></span><span aria-hidden="true">→</span>
          </button>
          {n.blocked && <span id="next-why" className="muted t-xs">Stop game data first, then switch. Nothing here is lost.</span>}
        </>
      ) : <span className="muted t-sm">No other match is scheduled in this event.</span>}
    </section>
  );
}
