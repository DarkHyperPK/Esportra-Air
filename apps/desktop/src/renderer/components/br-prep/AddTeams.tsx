// Quick team and Add from a list, opened from several places (Teams/Players, a lobby's Teams tab, Lobbies, the start
// screen): `useAddTeams` gives the openers and the drawer to render.
import { useState, type ReactNode } from 'react';
import type { Lobby, Snapshot } from '../../../shared/api.ts';
import type { Run } from '../../App.tsx';
import { AddFromList } from './AddFromList.tsx';
import { QuickTeam } from './QuickTeam.tsx';

export function useAddTeams(s: Snapshot, run: Run, scope?: { eventId?: string; lobby?: Lobby | null }): { quick: () => void; list: () => void; drawers: ReactNode } {
  const [open, setOpen] = useState<'quick' | 'list' | null>(null);
  const close = () => setOpen(null);
  const drawers = open === 'quick' ? <QuickTeam s={s} run={run} lobby={scope?.lobby} close={close} />
    : open === 'list' ? <AddFromList s={s} run={run} eventId={scope?.eventId} lobby={scope?.lobby} close={close} /> : null;
  return { quick: () => setOpen('quick'), list: () => setOpen('list'), drawers };
}
