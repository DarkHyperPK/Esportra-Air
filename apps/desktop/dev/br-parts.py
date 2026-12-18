# Battle royale graphics' parts (22 Nov), one source for both lists: writes the BR block (between "BR PARTS"
# markers) into src/shared/templates.ts (ids, labels, words, picture slots) and core/templates.js (plus selectors).
# Run: python3 dev/br-parts.py
import json, pathlib, re

W = 1
# Shared by every full screen: the backdrop, props, header, footer.
def frame(title_words=False, emblem=False, header=True):
  out = [
    ('field', 'Colour field', '.brf'), ('background', 'Background picture', '.brf > .br-slot.bg'), ('veil', 'Colour veil', '.b6-veil'),
    ('chutes', 'Parachutes', '.b6-chute'), ('crate', 'Airdrop crate', '.brf > .b6-crate'),
    ('footer', 'Footer', '.b6-ft'), ('footer.ci', 'Partner logos', '.b6-ft .b6-ci'), ('footer.line', 'Footer line', '.b6-fl'),
    ('footer.sponsors', 'Sponsors', '.b6-fr'), ('footer.sponsor', 'Sponsor logos', '.b6-sp'),
  ]
  if header:
    out += [
      ('header', 'Header', '.b6-hd'), ('header.logo', 'Esports logo', '.b6-hd .b6-logo'), ('header.rule', 'Header line', '.b6-rule'),
      ('header.event', 'Event line', '.b6-k'), ('header.eventmark', 'Event line marks', '.b6-k i'),
      ('header.title', 'Title', '.b6-hd h1') + ((W,) if title_words else ()),
      ('header.context', 'Context', '.b6-s > span'), ('header.dots', 'Context dots', '.b6-s > i'), ('header.progress', 'Progress marks', '.b6-pips i'),
      ('header.card', 'Context card', '.b6-card'),
    ]
  else:
    out += [('logo', 'Esports logo', '.brf > .b6-logo.solo')]
  if emblem:
    out += [('emblem', 'Event emblem', '.b6-emw'), ('emblem.picture', 'Emblem picture', '.b6-emw .br-slot'), ('emblem.text', 'Emblem name', '.b6-emblem.gen'), ('emblem.name', 'Emblem words', '.b6-emblem.gen b')]
  return out
TABLE = [
  ('table', 'Table', '.b6-tbl'), ('table.head', 'Column heads', '.b6-th span'), ('table.rows', 'Rows', '.b6-tr'), ('table.rank', 'Ranks', '.b6-tr .rk'),
  ('table.logo', 'Team logos', '.b6-tr .br-tl'), ('table.name', 'Team names', '.b6-tr .nm'), ('table.mp', 'Match point tags', '.b6-tr .nm em'),
  ('table.cols', 'Numbers', '.b6-tr .c'), ('table.bar', 'Bars', '.b6-tr .bar'), ('table.fill', 'Bar fills', '.b6-tr .bar > i'),
  ('table.elims', 'Elimination marks', '.b6-tr .bar em b'), ('table.mpline', 'Match point line', '.b6-tr .mpm'), ('table.total', 'Points', '.b6-tr .t b'),
]
SQUAD = [('players', 'Players', '.b6-sq'), ('players.photo', 'Player photos', '.b6-ph img'), ('players.shadow', 'No-photo shadows', '.b6-ph.none')]
CARD_DAY = [('day.label', 'Day labels', '.b6-day span'), ('day.number', 'Day number', '.b6-day b')]
CARD_MAP = [('mapcard', 'Map card', '.b6-mapc'), ('mapcard.picture', 'Map picture', '.b6-mapc .br-slot'), ('mapcard.name', 'Map name', '.b6-mapc span')]
G = {
  'brhud': ('Battle royale HUD', [
    ('rail', 'Points rail', '.brh-rail'), ('rail.head', 'Rail header', '.brh-head'), ('rail.title', 'Rail title', '.brh-head .t', W), ('rail.match', 'Rail match line', '.brh-head .c'),
    ('rail.sub', 'Rail info bar', '.brh-sub'), ('rail.subtext', 'Rail info line', '.brh-sub span'), ('rail.rows', 'Rail rows', '.brh-row'), ('rail.bars', 'Points bars', '.brh-row .bkx'), ('rail.mpline', 'Match point line', '.brh-row .mpl'),
    ('rail.emblem', 'Event logo', '.brh-head .brh-lg'), ('rail.rank', 'Ranks', '.brh-row .rk'), ('rail.logo', 'Team logos', '.brh-row .br-tl'), ('rail.name', 'Team tags', '.brh-row .nm'),
    ('rail.mp', 'Match point tag', '.brh-row .mpt', W), ('rail.pips', 'Alive marks', '.brh-row .br-pips i'), ('rail.elims', 'Elims', '.brh-row .el'), ('rail.points', 'Points', '.brh-row .pt'), ('rail.key', 'Key', '.brh-key span'),
    ('chip', 'Match chip', '.brh-chip'), ('chip.match', 'Match block', '.brh-chip .m'), ('chip.number', 'Match number', '.brh-chip .m b'), ('chip.of', 'Match count', '.brh-chip .m span'),
    ('chip.map', 'Map picture', '.brh-chip .mapthumb'), ('chip.event', 'Map and event', '.brh-chip .e'), ('chip.mapname', 'Map name', '.brh-chip .e b'), ('chip.line', 'Event line', '.brh-chip .e span'),
    ('grid', 'Points grid', '.brh-gridbox'), ('grid.head', 'Grid header', '.brh-ghead'), ('grid.title', 'Grid title', '.brh-ghead .t', W), ('grid.match', 'Grid match line', '.brh-ghead .m'), ('grid.count', 'Alive count', '.brh-ghead .c'), ('grid.tiles', 'Tiles', '.brh-tile'),
    ('grid.lead', 'Leader tile', '.brh-tile.lead'), ('grid.rank', 'Ranks', '.brh-tile .rk'), ('grid.name', 'Team tags', '.brh-tile .nm'), ('grid.points', 'Points', '.brh-tile .pt'), ('grid.pips', 'Alive marks', '.brh-tile .brh-dots i'), ('grid.elims', 'Elims', '.brh-tile .el'), ('grid.out', 'Out tiles', '.brh-tile.out'),
    ('strip', 'Top strip', '.brh-strip'), ('strip.match', 'Strip match', '.brh-strip .m'), ('strip.teams', 'Strip teams', '.brh-strip .t'), ('strip.rank', 'Strip ranks', '.brh-strip .rk'),
    ('strip.logo', 'Strip logos', '.brh-strip .br-tl'), ('strip.name', 'Strip tags', '.brh-strip .nm'), ('strip.points', 'Strip points', '.brh-strip .pt'), ('strip.alive', 'Teams left', '.brh-strip .al'), ('strip.alivenum', 'Teams left number', '.brh-strip .al b'),
    ('popup', 'Standings pop-up', '.brh-pop'), ('popup.title', 'Pop-up title', '.brh-phead .a', W), ('popup.line', 'Pop-up line', '.brh-phead .b'), ('popup.match', 'Pop-up match', '.brh-phead .b b'),
    ('popup.body', 'Pop-up table', '.brh-pbody'), ('popup.rows', 'Pop-up rows', '.brh-pr'), ('popup.rank', 'Pop-up ranks', '.brh-pr .rk'), ('popup.logo', 'Pop-up logos', '.brh-pr .br-tl'),
    ('popup.name', 'Pop-up names', '.brh-pr .nm'), ('popup.pips', 'Pop-up alive marks', '.brh-pr .brh-dots i'), ('popup.foot', 'Pop-up footer', '.brh-pfoot'), ('popup.footline', 'Pop-up footer line', '.brh-pfoot > span:first-child'), ('popup.pages', 'Page marks', '.brh-pfoot .pg i'), ('popup.points', 'Pop-up points', '.brh-pr .pt'),
    ('elim', 'Team eliminated', '.brh-elim'), ('elim.cam', 'Kill-cam frame', '.brh-elim .cam'), ('elim.corners', 'Frame corners', '.brh-elim .c'), ('elim.logo', 'Team logo', '.brh-elim .br-tl'),
    ('elim.text', 'Text plate', '.brh-elim .tx'), ('elim.word', 'Eliminated word', '.brh-elim .tx em', W), ('elim.name', 'Team name', '.brh-elim .tx b'), ('elim.line', 'Points and teams left', '.brh-elim .tx span'),
    ('elim.tick', 'Marker', '.brh-elim .tick'), ('elim.place', 'Place', '.brh-elim .place'), ('elim.hazard', 'Hazard stripe', '.brh-elim .hz'),
    ('moment', 'Moments', '.brh-mo'), ('moment.word', 'Moment word', '.brh-mo > em'), ('moment.logo', 'Moment team logo', '.brh-mo .br-tl'), ('moment.name', 'Moment name', '.brh-mo > b'),
    ('moment.line', 'Moment line', '.brh-mo > span:not(.br-tl)'), ('moment.bar', 'Zone bar', '.brh-mo.zone > i'),
    ('ltf', 'Live top fraggers', '.brh-ltf'), ('ltf.word', 'Top fraggers word', '.brh-ltf > em', W), ('ltf.players', 'Top fragger rows', '.brh-ltf > span'), ('ltf.rank', 'Top fragger ranks', '.brh-ltf > span > i'),
    ('ltf.logo', 'Top fragger logos', '.brh-ltf .br-tl'), ('ltf.name', 'Top fragger names', '.brh-ltf > span > b'), ('ltf.kills', 'Top fragger elims', '.brh-ltf > span > em'),
  ], {'chip.map': 'map'}),
  'br-lobby|full': ('Starting soon', frame(True, emblem=True) + [
    ('countdown.label', 'Countdown label', '.b6-k2'), ('countdown', 'Countdown digits', '.b6-cd .dg'), ('countdown.colon', 'Colon', '.b6-cd .col'),
    ('facts', 'Facts', '.b6-facts'), ('facts.label', 'Fact labels', '.b6-facts span'), ('facts.value', 'Fact values', '.b6-facts b'), ('facts.small', 'Fact small text', '.b6-facts small'),
    ('standings.title', 'Standings title', '.b6-lsh'), ('standings', 'Standings rows', '.b6-lr'), ('standings.rank', 'Ranks', '.b6-lr .rk'), ('standings.logo', 'Team logos', '.b6-lr .br-tl'),
    ('standings.name', 'Team names', '.b6-lr .nm'), ('standings.points', 'Points', '.b6-lr .v b'), ('standings.unit', 'Points word', '.b6-lr small'),
    ('map', 'Tactical map', '.b6-mapwrap'), ('map.picture', 'Map picture', '.b6-tac .b6-tacmap'), ('map.letters', 'Grid letters', '.b6-tx span'), ('map.numbers', 'Grid numbers', '.b6-ty span'),
    ('map.jump', 'Jump marker', '.b6-tfx .jump text'), ('map.north', 'North arrow', '.b6-north i'), ('map.n', 'North letter', '.b6-north b'),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item', 'emblem.picture': 'any', 'map.picture': 'map'}),
  'br-today|full': ("Today's matches", frame(True) + CARD_DAY + [
    ('stops', 'Matches', '.b6-stop'), ('stops.disc', 'Map discs', '.b6-disc'), ('stops.picture', 'Map pictures', '.b6-disc .br-slot'), ('stops.number', 'Match numbers', '.b6-disc .no'),
    ('stops.name', 'Map names', '.b6-dl b'), ('stops.status', 'Status tags', '.b6-dl .ss'), ('stops.winner', 'Winner tags', '.b6-dl .wn'), ('stops.logo', 'Winner logos', '.b6-dl .wn .br-tl'),
    ('stops.team', 'Winner names', '.b6-dl .wn em'), ('stops.win', 'Winner word', '.b6-dl .wn small'),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item', 'stops.picture': 'map'}),
  'br-rankings|full': ('Match results', frame() + CARD_MAP + TABLE + SQUAD + [
    ('winner', 'Winner block', '.b6-win'), ('badge.place', 'Winner place', '.b6-badge .p'), ('badge', 'Winner plate', '.b6-badge .n'), ('badge.name', 'Winner name', '.b6-badge .n b'), ('badge.line', 'Winner line', '.b6-badge .n span'),
    ('key', 'Key', '.b6-key span'), ('key.marks', 'Key marks', '.b6-key i'), ('empty', 'Waiting note', '.b6-none', W),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item', 'mapcard.picture': 'map'}),
  'br-overall|full': ('Overall standings', frame(True) + TABLE + [
    ('leader', 'Leader card', '.b6-ldc'), ('leader.label', 'Leader label', '.b6-ldc span', W), ('leader.name', 'Leader name', '.b6-ldc b'), ('leader.line', 'Leader points', '.b6-ldc em'),
    ('header.mp', 'Match point tag', '.b6-s .mpx'),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item'}),
  'br-day|full': ('Day standings', frame(True) + TABLE + [
    ('leader', 'Leader card', '.b6-ldc'), ('leader.label', 'Leader label', '.b6-ldc span', W), ('leader.name', 'Leader name', '.b6-ldc b'), ('leader.line', 'Leader points', '.b6-ldc em'),
    ('header.tag', 'Provisional tag', '.b6-prov', W), ('header.tagdot', 'Provisional dot', '.b6-prov i'),
    ('move', 'Place changes', '.b6-mv'), ('move.arrows', 'Arrows', '.b6-mv i'), ('days', 'Day bars', '.b6-dy .b6-tr .bar'), ('days.before', 'Earlier days', '.b6-dy .bar .d1'), ('days.today', 'This day', '.b6-dy .bar .d2'), ('days.pending', 'Unconfirmed points', '.b6-dy .bar .pv'),
    ('key.days', 'Key marks', '.b6-dy .b6-key i'), ('key.line', 'Key words', '.b6-dy .b6-key > span'), ('key.arrows', 'Key arrows', '.b6-dy .b6-key b'),
    ('empty', 'Waiting note', '.b6-none', W),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item'}),
  'br-wwcd|full': ('WWCD', frame(header=False) + SQUAD + [
    ('flares', 'Flares', '.b6-flare'), ('shards', 'Shards', '.b6-shard'), ('word', 'Winner word', '.b6-ww .b6-lt'), ('word.depth', 'Word depth', '.b6-ww .dp'), ('word.face', 'Word face', '.b6-ww .fc'),
    ('subline', 'Winner line', '.b6-wl', W), ('team', 'Team plate', '.b6-wteam'), ('team.match', 'Match', '.b6-wteam .a'), ('team.name', 'Team name', '.b6-wteam .b'), ('team.logo', 'Team logo', '.b6-wteam .br-tl'),
    ('team.points', 'Points block', '.b6-wteam .c'), ('team.value', 'Points number', '.b6-wteam .c b'), ('team.unit', 'Points word', '.b6-wteam .c span', W),
    ('stats', 'Player plates', '.b6-wst > div'), ('stats.name', 'Player names', '.b6-wst b'), ('stats.label', 'Stat labels', '.b6-wst span'), ('stats.value', 'Stat numbers', '.b6-wst em'),
  ], {'logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item'}),
  'br-mvp|full': ('Match MVP', frame(True) + CARD_MAP + [
    ('hero', 'MVP', '.b6-hero'), ('hero.number', 'Big 1', '.b6-hero .one'), ('hero.dials', 'Dials', '.b6-hero .dial'), ('hero.photo', 'MVP photo', '.b6-hp'),
    ('hero.photoimg', 'MVP photo picture', '.b6-hp img'), ('hero.shadow', 'MVP shadow', '.b6-hp .b6-ph.none'), ('hero.stats', 'Stat plates', '.b6-nums div'), ('hero.values', 'Stat numbers', '.b6-nums b'),
    ('hero.name', 'Player name', '.b6-hn b'), ('hero.team', 'Team line', '.b6-hn span'), ('hero.logo', 'Team logo', '.b6-hn .br-tl'),
    ('others', 'Players 2 to 4', '.b6-side'), ('others.rank', 'Ranks', '.b6-side .rk'), ('others.photo', 'Photos', '.b6-sp2'), ('others.photoimg', 'Photo pictures', '.b6-sp2 img'), ('others.shadow', 'Shadows', '.b6-sp2 .b6-ph.none'),
    ('others.name', 'Names', '.b6-side .inf b'), ('others.line', 'Team and numbers', '.b6-side .inf span'), ('others.values', 'Numbers', '.b6-side .n3 em'), ('empty', 'Waiting note', '.b6-none', W),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item', 'mapcard.picture': 'map'}),
  'br-champion|full': ('Champions', frame(header=False, emblem=True) + SQUAD + [
    ('rays', 'Rays', '.b6-rays'), ('word', 'Champions word', '.b6-cw .b6-lt'), ('word.depth', 'Word depth', '.b6-cw .dp'), ('word.face', 'Word face', '.b6-cw .fc'),
    ('team', 'Team plate', '.b6-cn'), ('team.logo', 'Team logo', '.b6-cn .br-tl'), ('team.name', 'Team name', '.b6-cn b'),
    ('stats', 'Stats', '.b6-cst div'), ('stats.value', 'Stat numbers', '.b6-cst b'),
    ('journey', 'Journey', '.b6-jr'), ('journey.label', 'Journey title', '.b6-jr .lab'), ('journey.sub', 'Journey line', '.b6-jr .lab span'), ('journey.marks', 'Match labels', '.b6-jr text'),
  ], {'logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item', 'emblem.picture': 'any'}),
  'br-teams|full': ('Teams in this lobby', frame(True) + [
    ('cards', 'Team cards', '.fd-tc'), ('cards.head', 'Card heads', '.fd-tch'), ('cards.logo', 'Team logos', '.fd-tch .br-tl'), ('cards.name', 'Team names', '.fd-tch b'),
    ('cards.seed', 'Seeds', '.fd-seed'), ('cards.players', 'Players', '.fd-tcp span'),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item'}),
  'br-drop|full': ('Drop map', frame(True) + [
    ('map', 'Tactical map', '.fd-drop'), ('map.picture', 'Map picture', '.fd-drop .b6-tacmap'), ('map.letters', 'Grid letters', '.fd-drop .b6-tx span'), ('map.numbers', 'Grid numbers', '.fd-drop .b6-ty span'),
    ('map.jump', 'Jump marker', '.fd-drop .b6-tfx .jump text'), ('map.north', 'North arrow', '.fd-drop .b6-north i'), ('map.n', 'North letter', '.fd-drop .b6-north b'),
    ('side.label', 'Flight path label', '.fd-dropside .fd-k', W), ('side.map', 'Map name', '.fd-big'), ('side.line', 'Match line', '.fd-line span'), ('side.legend', 'Legend', '.fd-legend span'), ('side.keys', 'Legend marks', '.fd-legend i'),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item', 'map.picture': 'map'}),
  'br-fraggers|full': ('Top fraggers', frame(True) + [
    ('cards', 'Player cards', '.fd-fc'), ('cards.top', 'Top card', '.fd-fc.top'), ('cards.rank', 'Ranks', '.fd-rk'), ('cards.photo', 'Photos', '.fd-fc .fd-ph'), ('cards.photoimg', 'Photo pictures', '.fd-fc .b6-ph img'),
    ('cards.shadow', 'No-photo shadows', '.fd-fc .b6-ph.none'), ('cards.kills', 'Elims', '.fd-kills'), ('cards.word', 'Elims word', '.fd-kills small'), ('cards.name', 'Player names', '.fd-pn'),
    ('cards.team', 'Team lines', '.fd-fc .fd-pt'), ('cards.logo', 'Team logos', '.fd-fc .fd-pt .br-tl'), ('cards.stats', 'Damage and knocks', '.fd-ps'), ('cards.values', 'Numbers', '.fd-ps em'),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item'}),
  'br-tom|full': ('Team of the match', frame(True) + [
    ('team', 'Team plate', '.fd-tomh'), ('team.logo', 'Team logo', '.fd-tomh .br-tl'), ('team.name', 'Team name', '.fd-tomh > b'), ('team.points', 'Points', '.fd-pts'), ('team.value', 'Points number', '.fd-pts b'),
    ('players', 'Player cards', '.fd-tp'), ('players.photo', 'Photos', '.fd-tp .fd-ph'), ('players.photoimg', 'Photo pictures', '.fd-tp .b6-ph img'), ('players.shadow', 'No-photo shadows', '.fd-tp .b6-ph.none'),
    ('players.name', 'Player names', '.fd-tp > b'), ('players.stats', 'Player numbers', '.fd-tps span'), ('players.values', 'Numbers', '.fd-tps em'),
    ('totals', 'Team numbers', '.fd-toms div'), ('totals.value', 'Team values', '.fd-toms b'),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item'}),
  'br-profile|full': ('Player profile', frame(True) + [
    ('photo', 'Photo', '.fd-pbig'), ('photo.img', 'Photo picture', '.fd-pbig .b6-ph img'), ('photo.shadow', 'No-photo shadow', '.fd-pbig .b6-ph.none'),
    ('team', 'Team line', '.fd-pinfo > .fd-pt'), ('team.logo', 'Team logo', '.fd-pinfo > .fd-pt .br-tl'), ('name', 'Player name', '.fd-pname'),
    ('tiles', 'Stat tiles', '.fd-tiles div'), ('tiles.value', 'Stat numbers', '.fd-tiles b'),
    ('bars.label', 'Bars title', '.fd-bars .fd-k', W), ('bars', 'Match rows', '.fd-bar'), ('bars.match', 'Match labels', '.fd-bar span'), ('bars.fill', 'Bars', '.fd-bar i'), ('bars.value', 'Damage', '.fd-bar b'), ('bars.elims', 'Elims', '.fd-bar em'),
    ('rating', 'Rating', '.fd-rating'), ('rating.word', 'Rating word', '.fd-rating span', W), ('rating.value', 'Rating number', '.fd-rating b'),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item'}),
  'br-mstats|full': ('Match stats', frame() + CARD_MAP + [
    ('table', 'Table', '.fd-ms'), ('table.head', 'Column heads', '.fd-ms .b6-th span'), ('table.rows', 'Rows', '.fd-ms .b6-tr'), ('table.rank', 'Ranks', '.fd-ms .rk'),
    ('table.logo', 'Team logos', '.fd-ms .br-tl'), ('table.name', 'Team names', '.fd-ms .nm'), ('table.bar', 'Damage bars', '.fd-ms .bar'), ('table.fill', 'Bar fills', '.fd-ms .bar i'),
    ('table.damage', 'Damage', '.fd-ms .bar b'), ('table.cols', 'Numbers', '.fd-ms .c'),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item', 'mapcard.picture': 'map'}),
  'br-pvp|full': ('Player vs player', frame() + CARD_MAP + [
    ('players', 'Player cards', '.fd-pvp'), ('players.photo', 'Photos', '.fd-pvph'), ('players.photoimg', 'Photo pictures', '.fd-pvp .b6-ph img'), ('players.shadow', 'No-photo shadows', '.fd-pvp .b6-ph.none'),
    ('players.team', 'Team lines', '.fd-pvn .fd-pt'), ('players.logo', 'Team logos', '.fd-pvn .br-tl'), ('players.name', 'Player names', '.fd-pvn > b'),
    ('players.rating', 'Rating lines', '.fd-pvr8', W), ('players.ratingvalue', 'Ratings', '.fd-pvr8 em'),
    ('vs', 'VS mark', '.fd-vs', W), ('rows', 'Stat rows', '.fd-pvrow'), ('rows.values', 'Numbers', '.fd-pvrow > b'), ('rows.label', 'Stat names', '.fd-pvrow > em'),
    ('rows.bars', 'Bar tracks', '.fd-pvb'), ('rows.fill', 'Bars', '.fd-pvb i'),
  ], {'header.logo': 'logo-esports', 'footer.ci': 'logo-ci', 'crate': 'item', 'mapcard.picture': 'map'}),
}
# The Game and Esportra looks (17 Dec, core/br-im.js): one layer "im" with its layers, on every full screen.
# They are on the page only in those looks (the parts audit checks each full screen in both).
IM = [
  ('im', 'Game and Esportra looks', '.im'), ('im.wall', 'Background picture', '.im-wall'), ('im.map', 'Map pictures', '.im .im-map3d, .im .im-mapimg, .im .im-mth, .im .im-pcart, .im .im-dcart'),
  ('im.ambient', 'Ambient light', '.im-amb'), ('im.light', 'Light', '.im-lit, .im-burst, .im-maplit, .im-pclt'), ('im.rays', 'Rays', '.im-rays'), ('im.shade', 'Shade', '.im-shade, .im-pcfd, .im-dcfd'),
  ('im.ghost', 'Ghost word', '.im-ghost', W), ('im.grid', 'Map grid', '.im-mapgrid'), ('im.zones', 'Zones and flight path', '.im-mapfx'), ('im.plane', 'Plane', '.im-planeic'),
  ('im.figures', 'Players', '.im-fig'), ('im.figure', 'Player pictures', '.im-fig .im-art'), ('im.rim', 'Rim light', '.im-fig .im-rim'), ('im.glow', 'Player glow', '.im-glow'),
  ('im.silhouette', 'No-picture silhouettes', '.im-sol'),
  ('im.p1', 'Player 1 picture', '.im-fig.p1 .im-art'), ('im.p2', 'Player 2 picture', '.im-fig.p2 .im-art'), ('im.p3', 'Player 3 picture', '.im-fig.p3 .im-art'), ('im.p4', 'Player 4 picture', '.im-fig.p4 .im-art'),
  ('im.hero', 'Hero picture', '.im-fig.mvp .im-art, .im-fig.pa .im-art, .im-fig.pb .im-art'),
  ('im.pod1', 'First place picture', '.im-fig.pod1 .im-art'), ('im.pod2', 'Second place picture', '.im-fig.pod2 .im-art'), ('im.pod3', 'Third place picture', '.im-fig.pod3 .im-art'),
  ('im.particles', 'Particles', '.im-pt i'), ('im.sweep', 'Light sweep', '.im-sweep'), ('im.vignette', 'Vignette', '.im-vig'), ('im.grain', 'Grain', '.im-grain'), ('im.beams', 'Beams', '.im-beams i'),
  ('im.top', 'Top bar', '.im-top'), ('im.logo', 'Esports logo', '.im-top .im-klogo'), ('im.wordmark', 'Esportra wordmark', '.im-word'), ('im.sep', 'Top bar line', '.im-top .im-sep'),
  ('im.event', 'Event line', '.im-ev'), ('im.corner', 'Top right line', '.im-trc .im-cap, .im-live'),
  ('im.bottom', 'Footer', '.im-bot'), ('im.ci', 'Partner logos (CI)', '.im-ci'), ('im.footlogo', 'Footer Esports logo', '.im-bot .im-klogo'), ('im.footline', 'Footer line', '.im-fl'), ('im.rule', 'Footer rule', '.im-rule'),
  ('im.presented', 'Presented by', '.im-pl', W), ('im.sponsor', 'Sponsors', '.im-spl, .im-spn'),
  ('im.marks', 'Game marks', '.im-haz, .im-cnr'),
  ('im.kicker', 'Kicker', '.im-kick'), ('im.tick', 'Kicker mark', '.im-tick'), ('im.title', 'Title', '.im-h, .im-ww, .im-cd', W), ('im.provisional', 'Provisional tag', '.im-prov', W), ('im.note', 'Waiting note', '.im-none', W),
  ('im.caps', 'Labels', '.im-cap'), ('im.glass', 'Panels', '.im-glass'),
  ('im.logos', 'Team logos', '.im-mono'),
  ('im.count', 'Countdown', '.im-count .d'), ('im.colon', 'Countdown colon', '.im-count .col i'), ('im.wheels', 'Wheels up line', '.im-ss-w'),
  ('im.lead', 'Leader card', '.im-lead'), ('im.leadname', 'Leader name', '.im-ln b'), ('im.leadvalue', 'Leader numbers', '.im-lv'),
  ('im.list', 'Match list', '.im-mrow'), ('im.listhead', 'Match list head', '.im-mhd span'), ('im.listno', 'Match numbers', '.im-mrow .no'), ('im.listmap', 'Map names', '.im-mrow .nm'), ('im.listtime', 'Times and winners', '.im-mrow .tm'), ('im.listnext', 'Next word', '.im-mrow .tm em'),
  ('im.emblem', 'Winner emblem', '.im-emb .im-mono'), ('im.ring', 'Emblem ring', '.im-ring'), ('im.emblemglow', 'Emblem glow', '.im-embglow'),
  ('im.plates', 'Player plates', '.im-plate'), ('im.platename', 'Player names', '.im-plate .n'), ('im.platevalue', 'Player numbers', '.im-plate .s b'), ('im.platelabel', 'Player labels', '.im-plate .s em'),
  ('im.names', 'Squad names', '.im-names span'),
  ('im.band', 'Team band', '.im-bnm'), ('im.bandname', 'Team name', '.im-bnm .x'), ('im.bandtag', 'Team tag', '.im-bnm .tg'), ('im.boxes', 'Number boxes', '.im-bx'), ('im.boxvalue', 'Numbers', '.im-bx b'), ('im.boxlabel', 'Number labels', '.im-bx span'),
  ('im.cards', 'Cards', '.im-pc, .im-fc, .im-dc'), ('im.cardedge', 'Card edge', '.im-pcedge, .im-dcedge'), ('im.rank', 'Card ranks', '.im-rk'), ('im.cardname', 'Card names', '.im-pci .nm'), ('im.cardpoints', 'Card points', '.im-pci .pts b'), ('im.cardunit', 'Card points word', '.im-pci .pts small'),
  ('im.cardteam', 'Card teams', '.im-pci .tm'), ('im.cardstats', 'Card numbers', '.im-pci .mini span'), ('im.cardvalue', 'Card number values', '.im-pci .mini b'),
  ('im.matchpoint', 'Match point', '.im-mp'), ('im.matchpointvalue', 'Match point number', '.im-mp b'),
  ('im.table', 'Table', '.im-tbl'), ('im.head', 'Column heads', '.im-th span'), ('im.headmark', 'Head mark', '.im-th .sq'), ('im.rows', 'Rows', '.im-tr'), ('im.rowrank', 'Ranks', '.im-tr .r'), ('im.move', 'Place changes', '.im-mv'),
  ('im.rowname', 'Team names', '.im-tr .n'), ('im.rowmp', 'Match point tags', '.im-tr .n em'), ('im.rowcols', 'Numbers', '.im-tr .c'), ('im.rowtotal', 'Totals', '.im-tr .t'),
  ('im.bars', 'Bars', '.im-tr .bar'), ('im.barfill', 'Bar fills', '.im-tr .bar i'), ('im.barvalue', 'Bar numbers', '.im-tr .bar b'),
  ('im.days', 'Match cards', '.im-dc .no'), ('im.tags', 'Status tags', '.im-tag'), ('im.dayname', 'Map names', '.im-dci .nm'), ('im.daytime', 'Times', '.im-dci .tm'), ('im.daywin', 'Winners', '.im-dci .wn'), ('im.daywinword', 'Winner word', '.im-dci .wn small'), ('im.daywinname', 'Winner names', '.im-dci .wn b'),
  ('im.teams', 'Team tiles', '.im-tc'), ('im.seed', 'Seeds', '.im-tc .seed'), ('im.teamname', 'Team names', '.im-tci b'), ('im.teamline', 'Tags and players', '.im-tci span'),
  ('im.mvpname', 'Player name', '.im-mvph .im-h'), ('im.mvpteam', 'Player team', '.im-mvt b'), ('im.rating', 'Rating', '.im-rate b'),
  ('im.stats', 'Stat rows', '.im-srow'), ('im.statlabel', 'Stat labels', '.im-srow .k'), ('im.statvalue', 'Stat values', '.im-srow .v'), ('im.track', 'Stat tracks', '.im-srow .trk'), ('im.fill', 'Stat bars', '.im-srow .f'), ('im.avg', 'Lobby average marks', '.im-srow .avg'), ('im.key', 'Key marks', '.im-skey i'),
  ('im.vs', 'VS', '.im-vs', W), ('im.pvrows', 'Comparison rows', '.im-pvrow'), ('im.pvvalue', 'Comparison numbers', '.im-pvrow b'), ('im.pvlabel', 'Comparison labels', '.im-pvrow em'), ('im.pvbars', 'Comparison tracks', '.im-pvb'), ('im.pvfill', 'Comparison bars', '.im-pvb i'),
  ('im.pvname', 'Player names', '.im-pvn b'), ('im.pvteam', 'Player teams', '.im-pvn span'), ('im.pvrating', 'Ratings', '.im-pvn em'),
  ('im.dropmap', 'Map name', '.im-dropmap'), ('im.legend', 'Legend marks', '.im-legend i'), ('im.legendword', 'Legend words', '.im-legend span'),
]
IM_SLOTS = {'im.wall': 'background', 'im.map': 'map', 'im.figure': 'character', 'im.p1': 'character', 'im.p2': 'character', 'im.p3': 'character', 'im.p4': 'character', 'im.hero': 'character',
            'im.pod1': 'character', 'im.pod2': 'character', 'im.pod3': 'character', 'im.logo': 'logo-esports', 'im.footlogo': 'logo-esports', 'im.ci': 'logo-ci'}
for g in G:
  if g.endswith('|full'):
    G[g] = (G[g][0], G[g][1] + IM, {**G[g][2], **IM_SLOTS})

def ts():
  out = ['// BR PARTS (generated by dev/br-parts.py) ›', '/** Battle royale graphics (22 Nov, core/br.js). */']
  for g, (title, parts, slots) in G.items():
    ps = ', '.join(json.dumps([p[0], p[1]] + ([1] if len(p) > 3 else [])).replace('"', "'") for p in parts)
    out.append(f"GRAPHICS[{json.dumps(g)}] = {{ title: {json.dumps(title)}, parts: [{ps}] }};")
    out.append(f"SLOTS[{json.dumps(g)}] = {json.dumps(slots)};")
  out.append('// ‹ BR PARTS')
  return '\n'.join(out)
def js():
  out = ['  // BR PARTS (generated by dev/br-parts.py) ›']
  for g, (title, parts, slots) in G.items():
    ps = ', '.join(json.dumps(list(p[:3]) + ([1] if len(p) > 3 else [])) for p in parts)
    out.append(f"  GRAPHICS[{json.dumps(g)}] = {{ title: {json.dumps(title)}, parts: [{ps}] }};")
    out.append(f"  SLOTS[{json.dumps(g)}] = {json.dumps(slots)};")
  out.append('  // ‹ BR PARTS')
  return '\n'.join(out)
root = pathlib.Path(__file__).resolve().parents[3]
for path, block, anchor in [(root / 'apps/desktop/src/shared/templates.ts', ts(), 'export function slotsOf'), (root / 'esportra-valorant-hud/core/templates.js', js(), '  function slotsOf')]:
  s = path.read_text()
  s = re.sub(r'\n *// BR PARTS \(generated.*?// ‹ BR PARTS', '', s, flags=re.S)
  i = s.index(anchor)
  s = s[:i].rstrip('\n') + '\n' + block + '\n' + s[i:]
  path.write_text(s)
print('BR parts written for', len(G), 'graphics')
