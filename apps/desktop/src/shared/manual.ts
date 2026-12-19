// The manual: one source for the Help page in the app and the PDF for crews. Written by situation:
// what you see, what to press. `{key:id}` is filled with the producer's own key for that action, and
// `{game}` with the game's name, so the manual always matches this PC.
import { ACTIONS, keyLabel, keyOf, type Keymap } from './keymap.ts';

export type Block = { p: string } | { steps: string[] } | { keys: string[] };

export interface ManualSection {
  id: string;
  title: string;
  blocks: Block[];
}

export const MANUAL: ManualSection[] = [
  { id: 'before', title: 'Before the show', blocks: [
    { p: 'Everything for a show is set up from its event and its match. Live comes last.' },
    { steps: [
      'Teams/Players: add your teams with their logos, and the players with their photos and in-game names. Do it once; every match uses them.',
      'Events: open your event (or make one). Branding holds its logo and colour; Talent and sponsors holds the people on air and the sponsors.',
      'Open tonight’s match from the event, or press New match. Work down its steps: Teams/Players (pick each side’s team and who plays), Talent and sponsors, Rundown, OBS, Player PCs and cameras.',
      'Rundown: add the screens of your show to Pre-show, Game, Between maps and Post-show. Each full-screen graphic comes up when you press Take, or by itself (for example when the map ends). Starting soon, Break, Desk and Ending are OBS scenes: you switch to them in OBS. The in-game HUD is one row; switch its parts there. Only what is in the Rundown goes to OBS. Each row picks its look: full screen, overlay bar (a bar over the game feed or the desk camera), or one of your templates. Make templates in Graphics studio › Looks: select a part of the graphic, then move it, resize it and change its colours, font, border, corners, depth and entrance; colours can follow the event\'s brand kit (Events › Branding). A HUD template also lines the scorebug up with the game\'s own timer. In the editor, Sample shows moments such as the pause, a banner or the scoreboard so you can style them, and Backdrop can show a screenshot of your own game. Starting soon, Break, Ending and the Desk pick their look on their Rundown rows.',
      'Overview lists anything still missing, with its fix beside it.',
      'Rehearse the match privately. Nothing reaches OBS.',
      'Press Go live at the end of the steps.',
    ] },
  ] },
  { id: 'golive', title: 'Going live', blocks: [
    { p: 'The match’s Overview lists what is ready and what is not, with a fix beside each warning. Warnings never stop you.' },
    { steps: [
      'Press Go live at the end of the match’s steps.',
      'Tick the box to allow game data. Leave it unticked to run without it.',
      'Switch autopilot on or off, then press Go live.',
      'When all three steps are done, start your stream in OBS. Air never starts or stops it.',
      'Press Open Live.',
    ] },
  ] },
  { id: 'round', title: 'A round', blocks: [
    { p: 'Graphics follow the match by themselves: score, rounds, kills and the big moments. Live shows what is on air and what happens next.' },
    { steps: [
      'Next shows autopilot’s next step with a countdown. Press {key:hold} to hold it, {key:skip} to skip it, or {key:take} to take it now.',
      'To put something up yourself, choose it from Moments or All graphics ({key:all}). It waits in Cued.',
      'Press {key:take} to take what is cued, or {key:stinger} to take it behind the stinger. While something is cued, {key:take} takes the cue, not autopilot’s next step.',
      'When a map ends with a team on 13 or more and ahead, Air counts it in the series and on the series graphics. A map stopped early (a remake) is not counted; set it in Fix data ({key:fix}) if it was.',
      'F-keys and Ctrl/Alt keys (such as {key:pause} and {key:stinger}) work while the game has focus, so you never click back into Air. {key:take}, {key:hold}, {key:skip} and the letter keys work inside Air. Settings › Keyboard shows which is which.',
    ] },
  ] },
  { id: 'between', title: 'Between rounds', blocks: [
    { p: 'The economy board and the round recap come up on their own in the buy phase and at round end. Switch either off in All graphics.' },
    { keys: ['layer:economy', 'layer:roundRecap'] },
  ] },
  { id: 'halftime', title: 'Halftime and map end', blocks: [
    { p: 'With autopilot on, halftime shows after the twelfth round and the map result when the map ends, each after its hold. Without autopilot, put them up from All graphics.' },
    { steps: ['Watch Next: it says which graphic comes up and when.', 'Press {key:hold} if the desk wants more time; {key:take} when ready.'] },
  ] },
  { id: 'desk', title: 'The desk', blocks: [
    { p: 'Air does not add a desk scene or camera sources to OBS: put your talent cameras in your own scenes and switch to them yourself; Air switches scenes only if you turn on Autopilot switches Air’s scenes (Go live › OBS), and then only between its own three.' },
    { steps: ['Show a person’s name with {key:talent}.', 'Read a sponsor with {key:sponsor}; the next sponsor comes up each time.'] },
  ] },
  { id: 'pause', title: 'Technical pause', blocks: [
    { p: 'Press {key:pause} for a technical pause, or {key:timeout} for a team timeout. A panel with a running clock goes on air, and autopilot waits. Press the same key again to end it.' },
  ] },
  { id: 'breaks', title: 'When something breaks', blocks: [
    { p: 'Air keeps graphics on air through every failure below. Read the line at the top of Live and press the button it offers.' },
    { p: 'The observer PC stops sending. Graphics hold the last full data and say the data is paused. Restart Esportra Player on that PC; the match carries on without resetting.' },
    { p: 'A player PC drops. That player’s health and abilities are hidden, never shown out of date. Their seat turns amber in the match’s Player PCs and cameras. Ask the player to reopen Esportra Player; it checks back in by itself.' },
    { p: 'Air restarts. Nothing changes on air. Air opens with “Recovered after a restart”; press Resume autopilot, or carry on by hand.' },
    { p: 'A camera drops. The desk shows that person’s photo instead. Send their camera link again from the match’s Player PCs and cameras.' },
    { p: 'A score or name is wrong. Press {key:fix}, correct it, and choose how long the fix lasts.' },
  ] },
  { id: 'checkin', title: 'Player check-in', blocks: [
    { p: 'For {game}, each player’s own PC adds what only players get. Open the match’s Player PCs and cameras and switch on “Allow other PCs to join”.' },
    { steps: [
      'On each player’s PC, open Esportra Player and enter the code and address shown in Player PCs and cameras.',
      'Each PC takes its seat by itself once the game lists the players.',
      'A seat says how fresh that player’s data is. Amber means it stopped.',
    ] },
  ] },
  { id: 'cameras', title: 'Talent cameras', blocks: [
    { p: 'In the event’s Talent and sponsors, give each person a camera link (they open it in a browser; nothing to install) or one of your OBS sources. Copy the link from the match’s Player PCs and cameras › Cameras. Video goes to your OBS; it is never recorded or kept.' },
  ] },
  { id: 'companion', title: 'Stream Deck and Companion', blocks: [
    { p: 'In Settings › Graphics control, choose Stream Deck / Companion, or Both. In Bitfocus Companion, add the Esportra Air connection and enter the address and key from Settings › Companion.' },
    { steps: [
      'Buttons put up full-screen graphics, lower thirds, toasts and pauses, and Take or Clear what is cued.',
      'Triggers react to the game: make a trigger on “event_count changed” with the condition “Last event is …”.',
      'The in-game HUD runs by itself and is not controlled from Companion. Air switches scenes only through the autopilot switch (Go live › OBS); Companion can, if you add that.',
    ] },
  ] },
  { id: 'keyboard', title: 'Keyboard', blocks: [
    { p: 'Change any key in Settings › Keyboard. Keys are saved on this PC.' },
    { keys: ['take', 'stinger', 'hold', 'skip', 'all', 'fix', 'pause', 'timeout', 'replay', 'toast', 'talent', 'poll', 'sponsor', 'spotlight'] },
  ] },
];

const LABEL: Record<string, string> = Object.fromEntries(ACTIONS.map((a) => [a.id, a.label]));

/** Fills `{key:id}` and `{game}`. */
export function fill(text: string, keymap: Keymap | undefined, game: string): string {
  return text.replace(/\{key:([\w:]+)\}/g, (_, id: string) => keyLabel(keyOf(keymap, id))).replace(/\{game\}/g, game);
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** The whole manual as one printable document (the PDF). */
export function manualHtml(keymap: Keymap | undefined, game: string, labels: Record<string, string> = LABEL): string {
  const block = (b: Block) => {
    if ('p' in b) return `<p>${esc(fill(b.p, keymap, game))}</p>`;
    if ('steps' in b) return `<ol>${b.steps.map((x) => `<li>${esc(fill(x, keymap, game))}</li>`).join('')}</ol>`;
    return `<table>${b.keys.map((id) => `<tr><td>${esc(labels[id] ?? id)}</td><td class="k">${esc(keyLabel(keyOf(keymap, id)))}</td></tr>`).join('')}</table>`;
  };
  return `<!doctype html><html><head><meta charset="utf-8"><title>Esportra Air manual</title><style>
  @page { size: A4; margin: 18mm 16mm; }
  body { font: 10.5pt/1.5 'Segoe UI', system-ui, sans-serif; color: #111; }
  h1 { font-size: 22pt; margin: 0 0 4pt; } .sub { color: #555; margin: 0 0 16pt; }
  section { break-inside: avoid; margin: 0 0 12pt; } h2 { font-size: 13pt; margin: 0 0 4pt; }
  p, ol { margin: 0 0 6pt; } ol { padding-left: 16pt; }
  table { border-collapse: collapse; } td { padding: 2pt 12pt 2pt 0; } td.k { font-family: Consolas, monospace; font-weight: 600; }
</style></head><body><h1>Esportra Air · running a show</h1><p class="sub">${esc(game)} · the keys are this PC’s</p>${MANUAL.map((s) => `<section id="${s.id}"><h2>${esc(s.title)}</h2>${s.blocks.map(block).join('')}</section>`).join('')}</body></html>`;
}
