## 3100-thornton

`/3100-thornton` on live against `/3100-thornton` on the rebuild (the frozen
`3100-thornton` template). The fullest of the five building pages; the other
four (`2255-ontario`, `2233-ontario`, `3333-empire`, `3355-empire`) cite this
section and list only what differs. Written 2026-12-15 from the capture
(`matching/spec/capture/pages/3100-thornton/index.html`: one minified line, 5,
holds the stylesheet then the markup; a citation is that file plus the selector
or element id), the freezer's manifest
(`matching/spec/freeze/3100-thornton.slots.json`), and a Playwright read of live
at 1440, 900, 834 and 390 on 2026-12-15 (slow 250 ms scroll first). Header and
footer: see shared chrome.

### Section census

9 live bands (`page-block-0` to `page-block-9`; band 0 and band 3 have no text)
plus the header and footer, cut by 9 anchors into 10 regions. Anchors follow
page-diff's rule (the first element in document order among `h1-h6, p, a, li,
span, div, section, button` whose whitespace-collapsed, lower-cased text starts
with the anchor), carry no comma, and were checked on live and on the deploy
preview (https://deploy-preview-5--media-studios.netlify.app) at 1440 and 390:
each resolves to the same element and y on both, in this order.

| #   | region                                                         | live id                                           | anchor                         | y at 1440 | y at 390 |
| --- | -------------------------------------------------------------- | ------------------------------------------------- | ------------------------------ | --------- | -------- |
| 0   | `top`: nav, band 0 (the hero), band 1's title and rule         | `navigation0`, `page-block-0`, `page-block-1` top | (none; above the first anchor) | 0         | 0        |
| 1   | band 1's three specification columns                           | `page-block-1`                                    | `Class A Office Building`      | 1087      | 647      |
| 2   | band 2, "Stacking Plan", and band 3 (the plan images, no text) | `page-block-2`, `page-block-3`                    | `Stacking Plan`                | 1530      | 1806     |
| 3   | band 4, the exterior photo                                     | `page-block-4`                                    | `Exterior Evening`             | 2814      | 2390     |
| 4   | band 5, the screening room                                     | `page-block-5`                                    | `Screening Room`               | 3595      | 2670     |
| 5   | band 6, the health club                                        | `page-block-6`                                    | `FIT Health Club`              | 4570      | 3051     |
| 6   | band 7, the commissary                                         | `page-block-7`                                    | `Commissary`                   | 5544      | 3431     |
| 7   | band 8, the two linked buildings                               | `page-block-8`                                    | `3355 Empire2255 Ontario`      | 6384      | 3771     |
| 8   | band 9, "Come Be A Part Of It."                                | `page-block-9`                                    | `Come Be A Part Of It.`        | 6984      | 4771     |
| 9   | footer, from the first contact row                             | `footer0h`                                        | `Leasing Team`                 | 7634      | 5421     |

Why some anchors read oddly:

- Band 0 has no text, so `#page-content`'s text starts with band 1's title
  ("Specifications") and an anchor on it would resolve to y 70, the page
  content's top, leaving the top region the 70px nav and folding the hero
  into region 1. `Class A Office Building` (the first column's heading) cuts
  inside band 1 instead (y 1087 against the band's top at 880): the title and rule
  stay with the hero in `top`.
- `3355 Empire2255 Ontario` runs the two link labels together because the nav's
  dropdown has links named `3355 Empire` and `2255 Ontario` (y 0, hidden), and
  an anchor on either label alone would resolve to the dropdown's `<a>`. The
  joined text is the band's own (live's markup has no whitespace between the two
  cells, and the rebuild's matches it). Other pages' anchors for this band are
  the same idea with their own pair.
- `Stacking Plan` has no earlier match (the nav text starts "Vision").

Heights per band (live; id: 1440 / 900 / 834 / 390): b0 810 / 506 / 469 / 400;
b1 650 / 972 / 1091 / 1366 (the 834 and 900 columns differ, see band 1); b2 207
at every width; b3 1079 / 697 / 651 / 379; b4 771 / 557 / 520 / 270; b5 965 /
711 / 667 / 370; b6 965 / 711 / 667 / 370; b7 830 / 616 / 579 / 329; b8 600 / 600
/ 600 / 1000; b9 600 at every width; footer 523 / 523 / 523 / 617. Page height
8107 / 6809 / 6682 / 5988. (b1 is 972 at 900 and 1091 at 834: `grid-3-s60`
goes to two columns at 900 and narrower; the 119px between the two is measured,
not derived from the stylesheet.)

### Type ladder (every text class the page uses, `pages/3100-thornton/index.html:5`)

Montserrat throughout; `.page0` is Montserrat 300, colour `#004F73`, on `#fff`
(`.page0{...color:#004F73;background:#fff;font-family:Montserrat}`); links
`a{color:#98ABB9}`.

| class    | weight | size / line-height | at 700px and narrower | other                                                                                                                                   |
| -------- | ------ | ------------------ | --------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| `.text0` | 600    | 32 / 48            | same                  | uppercase, margin 10px 0 (band 1's `h1` carries an inline `color:#fff`; "Stacking Plan" in `#004F73`)                                   |
| `.text5` | 600    | 18 / 36            | 15 / 20               | uppercase, margin 10px 0 (band 1's `h3`s carry inline `color:#fff`, `padding:0 0 20px`; band 8's chip labels are white from `.blocks1`) |
| `.text6` | 600    | 18 / 40            | same                  | uppercase, letter-spacing 1px, colour `#4B9FB4`, margin 10px 0 (the photo captions)                                                     |
| `.text4` | 400    | 44 / 60            | 35 / 45               | uppercase, 1px white outline (`text-shadow` on four corners), margin 10px 0                                                             |
| `.text1` | 300    | 22 / 36            | same                  | defined in the stylesheet, not used on this page                                                                                        |

Containers: `.blocks0container,.blocks1container{box-sizing:border-box;
padding:120px 4%; margin:0 auto; max-width:1280px}`, `padding:80px 4%` at 700
and narrower; the markup overrides it per band with an inline `padding` (named
below). Grids: `.grid-2{width:50%}`; `.grid-3-s60{width:calc(33.3% - 40px);
margin:0 60px 60px 0}` (zero right margin on every third at 900 and wider, no
bottom margin on the last row), `calc(50% - 40px)` at 900 and narrower, and
`100%` `display:block`, margin `0 0 60px` (none on the last) at 600 and
narrower. Ratio boxes: `.block-ratio-56_25-400px` (`padding-bottom:56.25%`,
`min-height:400px`), `.block-ratio-50_00-400px` (50%, `min-height:400px`).

### Per-region notes

**0. top: nav, band 0, band 1's title.**

- Nav: see shared chrome.
- Band 0 `#page-block-0`: `.block-ratio-56_25-400px`, so height = max(400, 56.25%
  of the width): 810 at 1440, 506 at 900, 469 at 834, 400 at 390. The photo is
  the band's own background (`d2803909…jpg`, `cover`, `center center`); in a
  `valignmiddle` holder (`min-height:400px`) a 800px logo (`39517775…png`, centred,
  `block-effects`).
- Band 1's top: the `section` starts at y 880 (70px nav + 810 hero), 539 at 834
  (70 + 469), 440 at 390 (40 + 400). Its ground is a gradient on an
  `abs-fill` layer, `linear-gradient(rgb(148,181,190) 0%, rgb(204,224,238) 100%)`;
  container inline `padding:120px 4%` (so 120px at 390 too: the inline value beats
  the 80px the class takes at 700 and narrower); `h1.text0` "Specifications"
  (white, inline), then a 51px rule icon (`26d897db…png`).

**1. Band 1, the three specification columns.**

- `cagrid data-spacing="60"` with three `grid-3-s60` cells,
  `#page-block-1-item-0` to `-2`, each `text-align:center`, container
  `padding:40px 10px`, `block-effects slight` (the third `delay05`): an `h3.text5`
  (white, `padding:0 0 20px`) with the value ("Class A Office Building",
  "199,000 total SF", "4 Stories") and a 253px icon (`8a8ae95f…`, `6959d48a…`,
  `6f54394c…`, one per column) with an empty row (`padding:30px 0 0`).
- 3 across at 1440 (one row, 650 tall); 2 + 1 at 900 and 834
  (`grid-3-s60` is 50% - 40px at 900 and narrower, 972 and 1091); 1 column at 600
  and narrower (1366 at 390, margin 60px between).

**2. Band 2 and band 3, "Stacking Plan" and the plan.**

- Band 2 `#page-block-2`: `text-align:center`, container `max-width:920px;
padding:120px 4% 0`, `block-effects`; `.block-body.text0` "Stacking Plan" and a
  50px icon (`a8b13f4e…png`). 207 tall at every width.
- Band 3 `#page-block-3`: `text-align:right`, container `max-width:none;
padding:0 0 60px`: a 3300px plan (`2f2a52b2…png`, ratio from the file, `contain`,
  full width) and under it a `cagrid` with one `grid-2` cell (`#page-block-3-item-1`,
  `padding:0`) holding a 1645px image (`a53354db…png`), so it sits in the right
  half. 1079 at 1440, 697 at 900, 651 at 834; at 390 the `grid-2` goes
  `display:block` (379). No text.

**3. Band 4, the exterior.** `#page-block-4`, `text-align:center`, container
`padding:0`: a 1920px photo (`ec292449…`, `contain`, full width) and a `.text6`
caption "Exterior Evening". 771 / 557 / 520 / 270.

**4 to 6. Bands 5, 6 and 7, the interiors.** Same structure as band 4 with
container `padding:60px 0 0`: a 1920px photo (`f27a38cd…`, `4d29093f…`,
`9235c500…`) and a `.text6` caption ("Screening Room", "FIT Health Club",
"Commissary"). 965 / 711 / 667 / 370 (bands 5 and 6) and 830 / 616 / 579 / 329
(band 7's photo is shorter).

**7. Band 8, the two linked buildings.**

- `#page-block-8` container `max-width:none; padding:200px 0 0` (the white
  gap above), `cagrid` of two `grid-2` cells, each `block-ratio-50_00-400px`
  (`padding-bottom:50%`, `min-height:400px`) with its own photo (`f86ab1a8…`
  `center center`, and `2b860d92…` `center bottom`), `cursor:pointer`, aligned
  `vertical-align:bottom`.
- Inside each cell, a chip pinned to the bottom (`valignbottom`,
  `min-height:400px`): `blocks1` ground `min-height:80px`, `.text5` label (white
  from `.blocks1`: "3355 Empire", "2255 Ontario"), and a 20px arrow
  (`22361958…`, `164dd633…`) at `margin:-4px 200px 0 0` (left cell) or
  `-4px 0 0 200px` (right cell). Chip colours: `rgb(73,161,183)` (3355) and
  `rgb(211,113,60)` (2255). The page links the two other buildings in this
  order: the cell content differs per page.
- 600 tall at 1440, 900 and 834 (200 + 400); at 600 and narrower the cells
  stack: 200 + 400 + 400 = 1000.

**8. Band 9, the closing line.** `#page-block-9` `section`, `text-align:center;
vertical-align:middle; min-height:600px`; container `valignmiddle` `padding:0 10%;
min-height:600px; height:1px` over a `block-effects` `valignmiddleitem`;
`h2.text4` "Come Be A Part Of It." (`#004F73` with the white outline, no photo).
600 at every width. `#custom-element0` follows it, empty.

**9. Footer.** See shared chrome. The cut sits at `footer0h`'s top, 50px below the
footer's own top (its padding): y 7634 against the footer's 7584.

### Interaction inventory (this page: 2 beyond the shared 5)

Two destinations, each reachable by three nested `cursor:pointer` elements (the
cell, its chip, its arrow: `#page-block-8-item-N`, `-item-0`, `-item-0-item-0`):

1. Band 8's left cell and chip: the building named on it.
2. Band 8's right cell and chip: the building named on it.

Nothing else on the page has a pointer cursor. Where each goes is set by live's
scripts, which the capture empties: confirm by clicking on live in Phase 5.

### Animation census

Blux `.block-effects` (`pages/3100-thornton/index.html:5`): `opacity:0` until
the box is in view, then 1s once, `cubic-bezier(.2,.55,.88,.95)`; `slight`
delays it .25s (`delay05` .5s). Elements: the hero logo, band 1's three columns
(the first two `slight`, the third `delay05`), band 2's content, band 9's
content. Bands 3 to 8 have no effect class.
