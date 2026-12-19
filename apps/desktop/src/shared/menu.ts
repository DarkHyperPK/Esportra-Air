// The menu (3 Dec redesign): page names and which menu item a page belongs to. Pure, so tests can read it.
import type { Page } from './api.ts';

/** What each page is called, for the top bar and the command palette. */
export const PAGE_NAME: Record<Page, string> = {
  console: 'Live', ready: 'Show', event: 'Shows', teams: 'Teams/Players', library: 'Graphics', studio: 'Graphics studio', scenes: 'OBS', outputs: 'Browser sources',
  capture: 'Player PCs and cameras', settings: 'Settings', help: 'Help',
};

/** Pages in the menu's order, for the command palette. */
export const PAGE_ORDER: Page[] = ['event', 'console', 'teams', 'library', 'studio', 'help', 'settings'];

/** The menu item a page belongs to: old ids (the match page, OBS, browser sources, devices, the studio) map to their new home. */
export const railOf = (page: Page): Page => (page === 'ready' || page === 'scenes' || page === 'outputs' || page === 'capture' ? 'event' : page === 'studio' ? 'library' : page === 'help' ? 'help' : page);

