## home

`/` on live against `/` on the rebuild (the frozen `home` template with its
text and images from Prismic). Written 2026-12-15 from the capture
(`matching/spec/capture/pages/index.html`: stylesheet on line 5, markup on lines
13 and 22; a citation is the line plus the selector or element id), the freezer's
slot manifest (`matching/spec/freeze/home.slots.json`), and a Playwright read
of live at 1440, 900, 834 and 390 on 2026-12-15 (slow 250 ms scroll first, so
the timer-loaded photos are in place). Header and footer: see shared chrome.

### Section census

The coverage denominator. 13 live bands (`page-block-0` to `page-block-12`;
the video band 7 and the photo bands 0 and 2 have no text) plus the header and
footer, cut by 11 anchors into 12 regions. Each anchor is the opening text of
an element, found by page-diff's rule (the first element in document order
among `h1-h6, p, a, li, span, div, section, button` whose whitespace-collapsed,
lower-cased text starts with the anchor), carries no comma, and was checked on
live and on the deploy preview (https://deploy-preview-5--media-studios.netlify.app)
at 1440 and 390: it resolves to the same element and the same y on both, in the
order below. A later repeat of the same words does not matter (the first match
wins); an earlier one would, which is why four anchors are longer than the
heading (see the notes in the table).

| #   | region                                                                                              | live id                                           | anchor                            | y at 1440 | y at 390 |
| --- | --------------------------------------------------------------------------------------------------- | ------------------------------------------------- | --------------------------------- | --------- | -------- |
| 0   | `top`: nav, band 0 (the hero photo and logo), band 1's title and rule                               | `navigation0`, `page-block-0`, `page-block-1` top | (none; above the first anchor)    | 0         | 0        |
| 1   | band 1's paragraph, and band 2 (the full-bleed photo, no text)                                      | `page-block-1-item-0`, `page-block-2`             | `Media Studios is a 19-acre`      | 1086      | 646      |
| 2   | band 3, three feature columns                                                                       | `page-block-3`                                    | `Location`                        | 2527      | 1353     |
| 3   | band 4, "Amenities": hero line, the photo and the four amenity rows                                 | `page-block-4`                                    | `AmenitiesPRIVATE HEALTH`         | 2931      | 2047     |
| 4   | band 5, "FUEL YOUR EVERYDAY", the icon row, "An Oasis Of Creativity", the building logos, the photo | `page-block-5`                                    | `FUEL YOUR EVERYDAY`              | 5731      | 4076     |
| 5   | band 6, "A Property Within", and band 7 (the film, no text)                                         | `page-block-6`, `page-block-7`                    | `A Property Within`               | 7326      | 5862     |
| 6   | band 8, the intro text and "Presented By" logos                                                     | `page-block-8`                                    | `A collection of 13 buildings`    | 8370      | 6348     |
| 7   | band 9, the quote on a gradient                                                                     | `page-block-9`                                    | `Be part of the community`        | 8873      | 6864     |
| 8   | band 10, "Burbank" and its three columns, and the map (`#burbank_map`)                              | `page-block-10`, `page-block-11` top              | `BurbankBe part of the community` | 9373      | 7364     |
| 9   | band 11's legend chips and the seven-logo panels under the map                                      | `custom-element1` (the chip row)                  | `The Burbank Portfolio`           | 12857     | 9412     |
| 10  | band 12, "Come Be A Part Of It."                                                                    | `page-block-12`                                   | `Come Be A Part Of It.`           | 13475     | 10928    |
| 11  | footer, from the first contact row                                                                  | `footer0h`                                        | `Leasing Team`                    | 13925     | 11378    |

Why some anchors read oddly:

- Band 0 has no text, so `#page-content`'s text starts with band 1's title
  ("Create And Grow") and an anchor on it resolves to y 70, the top of the page
  content, which would leave the top region the 70px nav alone and fold the whole hero
  into region 1. The paragraph anchor cuts inside band 1 instead (the title sits
  above the cut, in `top`, with the hero), y 1086 against the band's top at 880.
- `Location` is the heading `Location, Location` cut before its comma.
- `Amenities` alone would resolve to the nav link at y 22, so the anchor runs
  into the next line's text. Live's markup has no whitespace between the heading
  and the row under it (`AmenitiesPRIVATE HEALTH CLUB + WELLNESS SERVICE`), and
  the rebuild's matches it; if that markup ever gains whitespace, this and the
  `Burbank` anchor stop matching and page-diff names them as unresolved.
- `Burbank` alone would hit the nav link too, so it carries the first words of the
  column under it (`BurbankBe part of the community`).
- `Be part of the community` repeats inside band 10 (y 9580, 10369): the first
  match is band 9's `section` at 8873.
- `The Burbank Portfolio` is the first chip of the legend row under the map.
  The map itself stays in region 8 with band 10: its text on live is Google's
  error box ("Keystroke Action ...") and the rebuild's is MapLibre's, so neither
  is a stable anchor, and the map is a declared difference (LEDGER 2026-12-15,
  "the map"). The row sits 40px below the map (`margin-top:40px`).

Heights per band (live; id: 1440 / 900 / 834 / 390):
b0 810 / 506 / 469 / 400; b1 591 / 555 / 555 / 627; b2 1056 / 660 / 612 / 286;
b3 404 / 520 / 610 / 694; b4 2801 / 2509 / 2446 / 2030; b5 1594 / 1658 / 1621 /
1785; b6 385 / 387 / 387 / 281; b7 660 / 471 / 437 / 207; b8 503 / 575 / 575 /
515; b9 500 / 500 / 500 / 500; b10 2724 / 2319 / 2203 / 1328; b11 1378 / 1792 /
1792 / 2236; b12 400 at every width; footer 523 / 523 / 523 / 617. Page height
14398 / 13443 / 13198 / 11945.

### Type ladder (every text class the page uses, `pages/index.html:5`)

Family is Montserrat throughout (`.text0,.text1,.text3,.text4,.text5,.text8`
set `font-family:Montserrat`); `.page0` is Montserrat 300, colour `#004F73`,
on `#fff`; links `a{color:#98ABB9}`.

| class       | weight          | size / line-height | at 700px and narrower | other                                                                  |
| ----------- | --------------- | ------------------ | --------------------- | ---------------------------------------------------------------------- |
| `.text0`    | 600             | 32 / 48            | same                  | uppercase (`.map_icon,.text0,.text4,.text5`), margin 10px 0            |
| `.text1`    | 300             | 22 / 36            | same                  | normal case                                                            |
| `.text3`    | 300             | 18 / 24            | 18 / 24               | no margin rule                                                         |
| `.text4`    | 400             | 44 / 60            | 35 / 45               | uppercase, 1px white outline (`text-shadow` on four corners), m 10px 0 |
| `.text5`    | 600             | 18 / 36            | 15 / 20               | uppercase, margin 10px 0                                               |
| `.text8`    | 600             | 18 / 24            | same                  | no transform, margin 10px 0                                            |
| `.text9`    | 600             | 32 / 48            | 30 / 45               | `text-transform:none`, margin 10px 0                                   |
| `.map_icon` | (300 inherited) | 14 / normal        | same                  | uppercase, white on `#919FAD`, padding 8px; active `#fff` on `#4b4b6e` |

Containers (`pages/index.html:5`): `.blocks0container,.blocks1container
{max-width:1280px; margin:0 auto; padding:120px 4%; box-sizing:border-box}`,
`padding:80px 4%` at 700px and narrower; the markup overrides it band by band
with an inline `padding` (the bands below name them). Grids: `.grid-1` 100%,
`.grid-2` 50%, `.grid-4` and `.grid-5` 25% / 20%, becoming 33.33% at 1200 and
narrower and 50% at 900 and narrower; `.grid-3-s45` (33.3% - 30px, margin
`0 45px 45px 0`) becomes 50% - 30px at 900 and narrower; `.grid-3-s40` the
same with 40px; `.grid-1-s40`; at 600 and narrower every `.grid-*` is 100% and
`display:block`. Hover: `.ef-h-grow-s:hover` scales 1.1 but only the hidden overlay
buttons use it; the other hover rules are the nav's and `.buttons0:hover`.

### Per-region notes

**0. top: nav, band 0, band 1's title.** Nav: see shared chrome.

- Band 0 `#page-block-0`: `.block-ratio-56_25-400px` (a `:before` with
  `padding-bottom:56.25%`, `min-height:400px`), so height = max(400, 56.25% of the
  width): 810 at 1440, 506 at 900, 469 at 834, 400 at 390. Photo `6aff736e…jpg`
  as the band's own `cover`, centred, background; inside, the 800px logo
  (`c6c2ce93…png`, ratio 9.35673%) centred by `.valignmiddle`, with a
  `.block-effects` fade, and below it a 80px icon (`a73600fd…png`, a square)
  in `#page-block-0-item-0` (`cursor:pointer`, container `padding:60px 0 0`).
- Band 1 `#page-block-1`: a `section`, `text-align:center`, gradient ground
  `linear-gradient(rgb(0,79,115) 0%, rgb(75,148,180) 100%)`, container
  `max-width:600px; padding:120px 4% 200px` (inline, so it does not step
  down to 80px at 700 and narrower the way the class does).
  `h1.text0` "Create And Grow" (white, uppercase), then the 51px rule icon
  (`26d897db…png`, ratio 13.7255%), then `#page-block-1-item-0` with the
  `.text1` paragraph at `padding:40px 0 0`, white on the gradient.
  Measured 591 at 1440, 555 at 900 and 834, 627 at 390.

**1. Band 1's paragraph, band 2.**

- Band 2 `#page-block-2`: `.block-ratio-73_33` photo band (`ca5f0151…jpg`
  `cover`, centred; `padding-bottom:73.33%`, no min-height): 1056 at 1440, 660
  at 900, 612 at 834, 286 at 390. Nothing in it is text.

**2. Band 3, three feature columns.**

- `#page-block-3` is a `section`, `text-align:center`, same blue gradient as
  band 1, container `blocks1container` over `.valignmiddle`. `cagrid
data-spacing="45"` with three `grid-3-s45` cells, each `h3.text8` and a
  `.text3` body, left aligned: three across at 1440 (404 tall), two and one at
  900 and 834 (520 / 610), one at 600 and narrower (694 at 390).

**3. Band 4, "Amenities".**

- `#page-block-4` white, container `padding:60px 4%`; `.block-subtitle.text0`
  "Amenities" (a `div`, not a heading), a 40px icon (`bf56be7d…png`, ratio
  17.5%), then `cagrid data-spacing="40"` of four `grid-1-s40` rows
  (`margin:0 40px 40px 0`, none on the last at 600 and wider).
- Row 0 `#page-block-4-item-0`: container `padding:100px 0 0`; a 1920px photo
  (`187a2436…jpg`, ratio 56.25%, `contain`) and under it a `cagridnostack`
  line, "PRIVATE HEALTH CLUB + WELLNESS SERVICE" (`.text5`, `padding:0 40px 0
0`) beside a 20px arrow icon; `#page-block-4-item-0 .cagridnostack .cagriditem
{max-width:calc(100% - 30px)}` (`pages/index.html:5`).
- Row 1 `#page-block-4-item-1`: three `grid-3-s40` tiles, each
  `block-ratio-66_67` (photo `cover`, a black overlay `rgba(0,0,0,.4/.39/.35)`)
  with a 300px logo centred (ratio 12.5636%). Three across at 1440, two and one
  as `grid-3-s40` narrows.
- Rows 2 and 3: a 1920px photo (ratio 56.25%) with a `.text5` caption,
  "Two Full Service Commissaries + Coffee shop" and "96-Child Day Care Facility".
- Band is 2801 at 1440, 2509 at 900, 2446 at 834, 2030 at 390.

**4. Band 5, "FUEL YOUR EVERYDAY".**

- `#page-block-5` `section`, gradient `linear-gradient(rgb(128,182,165) 0%,
rgb(0,79,115) 100%)`, container `max-width:none; padding:0`; four stacked
  items, all centred.
- Item 0: container `padding:120px 4% 100px`; `h3.text8` "FUEL YOUR EVERYDAY"
  (white); six amenity cells (`cagrid data-spacing="20"`, each 64px icon plus an
  `h4.text8`, white, container `padding:10px`, `block-effects slight`): Outdoor
  WiFi, Valet Service, EV Charging, Coffee Bars, Recreation, Screening Rooms
  (item ids 0-3, 5, 6; there is no item 4).
- Item 1: `h3.text0` "An Oasis Of Creativity", the 51px rule icon, and an
  empty, absolutely placed `valignbottom` item (`margin:0 0 -30px`, `z-index:3`).
- Item 2: container `padding:20px 4% 100px`; `.text3` "Select a building to
  learn more:" (`padding:0 0 40px`), then five `grid-5` cells (20% each, 33.33%
  at 1200 and narrower, 50% at 900, 100% at 600) with the building logos, widths
  170, 140, 140, 115 and 115px, cells `padding:10px 10px 60px`,
  `cursor:pointer` (links).
- Item 3: a `.block-ratio-56_25` photo (`4f32e392…jpg`, `cover`).
- Measured 1594 at 1440, 1658 at 900, 1621 at 834, 1785 at 390.

**5. Band 6 and band 7.**

- `#page-block-6` `section`, `text-align:center; cursor:pointer`, container
  `max-width:600px`: `h2.text5` "A Property Within", the 1183px portfolio logo
  (`f4d5a5fe…png`), and a 40px icon in a `padding:40px 0 0` cell. 385 at 1440,
  387 at 900 and 834, 281 at 390.
- `#page-block-7`: the film. Container `padding:0 4%`, a relatively placed
  `<video>` at 100% x 100% in a box whose height comes from its own width
  (`padding-bottom:56.25%`, so 660 at 1440: 56.25% of the 1177.6 inner width),
  no poster. 471 at 900, 437 at 834, 207 at 390. A pure-video region.

**6. Band 8, the intro text.**

- `#page-block-8` container `valignbottom`: `.text1.margin-50r` "A collection of
  13 buildings ..." (`margin-right:50%`, 0 at 800 and narrower), `.text5`
  "Presented By" (`padding:20px 0 0`) and two logos (130px and 150px wide, in
  `cagrid` `grid-any` cells, `padding:20px 20px 0 0`). 503 at 1440, 575 at 900
  and 834, 515 at 390.

**7. Band 9, the quote.**

- `#page-block-9` `section`, `min-height:500px`, gradient
  `linear-gradient(rgb(118,179,168) 0%, rgb(205,216,219) 100%)`; container
  `max-width:none; padding:120px 10%; min-height:500px; height:1px` (the
  `height:1px` makes the container grow with its content while `min-height`
  holds it at 500); a 51px rule icon and `h2.text9` (a `<br>` then "Be part of
  the community among the biggest names in entertainment."), centred.
  500 at every width.

**8. Band 10 and the map.**

- `#page-block-10` `section`: `h2.text0` "Burbank", a 40px icon, then three
  stacked items, each container `padding:60px 0 0`: a 1078-1080px photo
  (`a3a15d38…`, `7cb5313b…`, `79d714e5…`; the first and third `cover`, the
  second `contain`) over an `h3.text5` line. 2724 at 1440, 2319 at 900, 2203 at
  834, 1328 at 390.
- `#page-block-11` (white, container `padding:120px 4%`): `#custom-element1`
  holds `#burbank_map` (inline `height:600px`, 1165 wide at 1440). Live
  shows Google's retired-API error state (grey ground, no pins); the rebuild draws
  a MapLibre map. A declared difference (LEDGER 2026-12-15, "the map").
  The map is the one place where a text probe differs between the two pages
  (Google's `Keystroke Action` list against MapLibre's `Use Ctrl + scroll`).

**9. The legend chips and the logo panels.**

- The chip row is a `div` with inline `margin-top:40px; font-size:0` holding four
  `.map_icon` spans: `The Burbank Portfolio`, `Studio And Offices`, `Retail And
Dining`, `Hotel And Services` (14px, uppercase, `width:25%`, 50% at 990 and
  narrower, 100% at 500 and narrower; white 1px right border). Each has a plus
  mark (`.map_icon_plusm`) that becomes a minus when `data-clicked="1"`.
- Four panels (`#page-block-11-item-0` to `-item-3`, each `padding:20px 0`),
  one per chip; on live item 0 shows and items 1 to 3 are at height 0, at
  1280 and 390 (LEDGER 2026-12-15, "the map"). Item 0 is a `cagrid` of seven
  `grid-4` cells (`padding:20px 4%`): The Pointe, The Tower, The Pinnacle I, The
  Pinnacle II, 3800 Alameda, Media Studios, Central Park, each an `h4.text5`, a
  `.text3` address and a `Visit Website` link (`.text8`, `a.links`). `grid-4` is
  25% (four across, then three), 33.33% at 1200 and narrower, 50% at 900 and
  narrower, 100% at 600 and narrower. Items 1 to 3 are logo grids: `grid-2`
  cells of one 1701px or 851px logo each (`b84aa3c5…`, `e0ecfa2b…`, `c73c9036…`,
  `4fff9450…`; item 3's cell carries the id `page-block-11-item-3-item-4`),
  hidden on live unless their chip is active.
- Band 11 is 1378 tall at 1440 (map plus chips plus panel), 1792 at 900 and
  834, 2236 at 390.

**10. Band 12.**

- `#page-block-12` `section`, `text-align:center; min-height:400px`, white
  ground; container `padding:150px 10% 0; min-height:400px; height:1px`;
  `h2.text4` "Come Be A Part Of It." in the inherited `#004F73` with the
  four-corner white outline (no photo behind it). 400 at every width. The
  same section holds `#custom-element2`, live's hidden overlay buttons
  (close, arrows, loader; all `display:none`).

**11. Footer.** See shared chrome. The footer cut sits at `footer0h`'s top,
50px below the footer's own top (its padding); the anchor is the first row
of text, `Leasing Team`.

### Interaction inventory (home: 7 beyond the shared 5)

Every `cursor:pointer` and clickable item in the capture; the targets are set
by live's scripts, which the capture empties (check by clicking on live in
Phase 5):

1. The hero's 80px icon (`#page-block-0-item-0`, `cursor:pointer`).
2. The arrow icon in band 4 row 0 (`#page-block-4-item-0-item-1`, `cursor:pointer`).
3. Band 6 (`#page-block-6`, `cursor:pointer`).
4. The five building logos in band 5 (`#page-block-5-item-2-item-0-item-N`).
5. The film's native controls (band 7).
6. The map: drag and zoom.
7. The four legend chips (`.map_icon[data-clicked="1"]`) and the seven
   `Visit Website` links beside them.

### Animation census

Blux `block-effects` (`pages/index.html:5`): `opacity:0` until the box is
within the viewport, then 1s, `cubic-bezier(.2,.55,.88,.95)`, once;
`fadeInUpShort` (25px travel) is the only keyframe set in the stylesheet. In
the markup: the hero logo (`block-effects`), band 1's content, and the six
amenity cells in band 5 (`block-effects slight`, a .25s delay). Nothing else
on the page animates apart from the film and the map.
