# PUBG MOBILE: rules for livestream graphics

Read on 17 Dec 2026 from the licensed partner kit's guideline files:

- *PUBG MOBILE VISUALS FORMAT (Social media & livestream)*, a slide deck;
- *PUBG MOBILE Tournament License Guideline*, a PDF;
- *PUBG MOBILE 3rd Party Tournament Supports*, a slide deck;
- *PUBG MOBILE Brand Guidelines* (November 2025), a PDF in the kit's assets folder.

This page is a summary in our own words. The kit itself, its pictures and its documents never go in git. Where a rule is open to more than one reading, the reading Air follows is given.

## Logos

**Which logo.**
- Every visual shows the PUBG MOBILE Esports logo or the PUBG MOBILE logo. The Esports logo is the one the kit asks tournaments to use.
- Show one of the two, not both.
- Use the latest (2026) version. It has no ® at the top right, no vintage effect, a larger "MOBILE" and a smaller "ESPORTS".

**Placement.**
- The game logo goes top left.
- The CI set goes bottom left.
- The kit's own 16:9 examples use these corners. The brand guideline also shows a central placement.

**Size.**
- The deck says the game logo must not be too small and should take "1/7 of the visual". It does not say whether that means width, height or area.
- Its own approved livestream example draws the logo at about 6% of the frame's width.
- Air draws it 84 px tall at 1080p (about 96 px wide). That is a little larger than the approved example.
- The digital minimum is 60 px wide (HD) or 120 px wide (4K).

**Clear space.**
- Keep space around the logo equal to the height of the "P" in PUBG.
- In tight places the space may shrink to the width of the "P", but no further.
- Keep the logo away from the frame's corner.

**Colours of the logo.**
- There are three variants: white, yellow and black.
- White is the primary variant. Yellow or white go on dark backgrounds, black on light ones.
- Use a variant as it is. Never recolour it.

**Never do these to a logo.**
- No gradient.
- No rotation.
- No transparency.
- No glow, shadow or blur.
- No change of colour, size ratio or letter spacing.
- Never show the "PUBG" letters on their own.
- Never place it on a busy background that hides it.

**The CI set.**
- The CI set is KRAFTON, LEVEL INFINITE and LIGHTSPEED STUDIOS, with the legal line under them: "© 2026 KRAFTON, Inc. All rights reserved. © 2019–2026 Proxima Beta Pte. Limited. All rights reserved."
- Use it whole, with the current year. Never crop it, take a logo out of it or retype its legal line.
- It goes bottom left, about as large as the game logo, and away from the corner.
- The KRAFTON logo follows the same rules as the game logo: no strokes, gradients, pattern fills, transparency or effects, and no colours the brand did not name.

**Sponsors.**
- Sponsor and partner logos may go anywhere, except next to the game logo or the CI set.
- A sponsor's logo may not be built into the tournament logo.

## Assets

- Use only PUBG MOBILE's own assets: the kit's characters, maps, scenes, vehicles, items and wallpapers.
- Never use anything from PUBG: BATTLEGROUNDS (PC), from other games, or from Korean, Japanese or Chinese teams' material.
- Never modify the game's assets or logos.
- Elements such as the helmet are used whole. A trophy, for example, may not change the helmet.
- Don't use the character with the afro hair and the yellow-green tracksuit. The deck shows him as an example of what not to do. He is not in the kit's Characters folder that Air's pack is built from.

## Colours and type

**Brand colours.**

| Colour | Value | Use |
|---|---|---|
| Primary | Yellow `#FFB60E` (PMS 1235C) | The game's main colour |
| Secondary | Black `#111111` | Background |
| Secondary | Dark grey `#323232` | Background |
| Secondary | Off-white `#F3F3F3` | Background |
| KRAFTON | Black `#000000`, grey `#949495`, light grey `#EFEFEF`, white | KRAFTON's own colours |

**Fonts.**
- Headlines: "PUBG BATTLEGROUNDS" or Refrigerator Deluxe ExtraBold.
- Sub-heads: Refrigerator Deluxe Regular.
- Body: Roboto Condensed Regular, or Noto Sans Regular.
- Refrigerator Deluxe needs an Adobe licence. Other alphabets use the matching Noto Sans.

## Words and legal lines

**Naming.**
- Write the game as "PUBG MOBILE", in full and in capitals. Never "PUBGM" or "PUBG Mobile". This rule is for press releases, and Air follows it on graphics too.
- Use a trademark as an adjective. Never in the plural, possessive or hyphenated, and never mixed with another mark.
- Add ® at its first prominent use in a headline or text. The marks include PUBG®, PUBG MOBILE®, Erangel®, Miramar®, Sanhok®, Vikendi® and Winner Winner Chicken Dinner®.

**Copyright.**
- The copyright line is "© 2026 KRAFTON, Inc. All rights reserved." (or "© 2026 KRAFTON, Inc.").
- It belongs on all promotional material.
- On full screens it comes with the CI set.

**The tournament.**
- The tournament must not suggest it is part of the official PUBG MOBILE esports ecosystem.
- Its name must not contain a sponsor's brand.
- Its website and terms must say who runs it, and that PUBG MOBILE, Tencent and KRAFTON do not.

**Sponsors.**
- The PUBG MOBILE Esports team approves every sponsor before the event.
- The licence lists banned categories: other games and game publishers, consoles, other esports events, gambling, fantasy esports, prescription drugs, firearms, adult content, tobacco, alcohol, counterfeit marketplaces, crypto, political campaigns and non-reputable charities.

## Review before the event

- A tournament with a livestream and a prize pool over USD 3,000 sends its broadcast visual package for review before it starts. The review takes 3 to 5 working days.
- A Major tournament must follow the brand and asset guidelines and the livestreaming specification.

## How Air follows these rules

**The Game look** (PUBG MOBILE full screens, `core/br-im.js`, `data-look="game"`):
- **Logo.** The yellow PUBG MOBILE Esports logo sits top left, whole and unchanged: no filter, tint, transparency or effect. It is 84 px tall and 72 px from the left edge, with clear space at least the "P"'s height. The white logo stands in when a pack has no yellow one.
- **CI set.** The CI set sits bottom left, whole with its legal line: never cropped, never retyped. It is 84 px tall, as large as the game logo.
- **Sponsors.** "Presented by" sponsors sit at the far right of the footer, never next to the logos.
- **Kit art.** Characters, scenes, maps and wallpapers are drawn as the kit gives them. Light, shade and particles are separate layers above or behind the art, never filters on it. The rim light is a coloured copy behind the character. The art may be moved, scaled and set in perspective.
- **Colours and type.** Yellow `#FFB60E` on near-black, and Roboto Condensed: the kit's body font, standing in for its licensed headline fonts.
- **Words.** "WINNER WINNER CHICKEN DINNER" carries ® on the Match winner screen.
- **No licence.** Without a licensed pack, no kit picture or logo is drawn. The screens fall back to graded silhouettes and the event's own name.

**The Esportra look** grades the kit's art into black and rose, which is a change to the art. It draws Esportra's wordmark top left and the PUBG MOBILE Esports logo (white, unchanged) bottom left, without the CI set. For a licensed tournament whose broadcast package is reviewed, use the Game look. To use the Esportra look, have it approved by the PUBG MOBILE Esports team first. Air says so beside the look picker.

## Still open

- What "1/7 of the visual" measures.
- Whether ® is expected on every map name in broadcast graphics. Air adds it only to the "Winner Winner Chicken Dinner" headline.
- Whether light layers over kit art count as modifying it.

Ask the PUBG MOBILE Esports team when the first broadcast package goes for review.
