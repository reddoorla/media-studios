## shared chrome

Site-wide furniture that renders the same on all six pages: the header (nav,
the Buildings dropdown, the phone menu) and the footer. Written 2026-12-15 from
the capture (`matching/spec/capture/pages/index.html`, `3100-thornton/index.html`
and the other four; each is one minified file, stylesheet on line 5, markup on
line 5 or 13 and 22 of the home page; a citation is the file plus the selector
or element id) and measured on https://www.mediastudiosburbank.com on
2026-12-15 by Playwright at 1440, 900, 801, 800 and 390 (photos settled by a
250 ms scroll first). The five building pages' stylesheets and the home page's
carry the same nav and footer rules (they differ only in `box-sizing` rule
order and the grid classes), so one section serves all six.

### Header

Citations: `pages/index.html:5` and `pages/3100-thornton/index.html:5`,
selectors `.navigation0*`; markup `nav#navigation0`.

- `nav#navigation0.navigation0`: inline `position:absolute; left:0; top:0;
right:0; min-height:40px` (`data-type="sticky"` is not honoured; the nav
  scrolls away). White ground (`.navigation0,.navigation0-subHolder
{background-color:#fff}`), `padding:10px 4%`, `z-index:10`. Measured 70.4
  tall at 1440, 900 and 801; 40 tall at 800 and 390.
- Page offset: `#page-content` starts at y 70 (801 and wider) and y 40 (800
  and narrower). The captured stylesheet has no rule for it: live's script pads
  the page by the nav's height after load (LEDGER 2026-12-15, "phone pages' top
  padding"). The same 70/40 is the first thing a region cut sees.
- Inner box `.navigation0h` `max-width:1280px; margin:0 auto`; `.navigation0row`
  `display:flex`; left `ul` holds the logo, right `ul` the links
  (`.navigation0right{margin-left:auto;text-align:right}`); `.navigation0center`
  is empty.
- Logo: `/` link, the 250px-wide wordmark `d6b0dbf2…png`, ratio 9.35673%
  (inline `padding-bottom`), so 23.4 tall. Measured x 90 y 20 at 1440 (the 1280
  box starts at x 80, plus the link's 10px margin), x 46 at 900 (4% padding
  36 + 10), x 42 at 801.
- Links, `a.navigation0ullia`, live order `Vision` (`/#1`), `Amenities` (`/#4`),
  `Buildings` (a `div`, no href, `data-subnav-target="1"`), `Burbank` (`/#6`),
  `Contact` (`/#12`). Hashes are live's own band numbers; its script scrolls
  the home page to `#page-block-N` from any page (LEDGER 2026-12-15, "nav
  anchors"). Style: Montserrat 300 16px, normal line-height,
  colour `#4b4b6e`, `padding:0 0 6px; margin:10px; border-bottom:1px solid
transparent`, `display:inline-block`, no underline
  (`.navigation0ullia`, `3100-thornton/index.html:5`). Hover:
  `.navigation0right .navigation0ullia:hover{border-bottom:1px solid #98ABB9}`
  plus an absolutely placed 1px `:before` rule 4px below (same colour).
- Measured at 1440 (x, y, w, h): Vision 935.5, 22.2, 47.4, 26; Amenities 1002.8,
  22.2, 80.3, 26; Buildings 1103.2, 21.5, 75.4, 27.3; Burbank 1198.6, 22.2,
  69.1, 26; Contact 1287.7, 22.2, 62.3, 26. The right edge is 80 + 1280 = 1360
  less the last link's 10px margin; the same widths and y at 900 and 801, shifted
  left with the viewport.
- The `▼` after "Buildings" (`.navigation0-subIcon`) is in the markup but
  `display:none` (`.navigation0-subIcon{display:none}`), so it never shows. A
  `textContent` read of the nav still contains it, which is why a text anchor
  that starts with "Buildings" would read differently from what a visitor sees.

### The Buildings dropdown

- `ul.navigation0-subHolder` inside the Buildings `li` (inline
  `margin:0; padding:0; display:none`), five links in order `3100 Thornton`
  (`/3100-thornton`), `2255 Ontario`, `2233 Ontario`, `3333 Empire`,
  `3355 Empire`. It opens from live's script on hover of the trigger
  `div`; measured open at 1440: `position:absolute; z-index:10`, left 1103.2 (the
  trigger's left edge), top 48.9 (the trigger's bottom), 133.1 x 230, white
  ground, no shadow; the five links at y 58.9, 104.9, 150.9, 196.9, 242.9
  (46px pitch: the 26px link box, which includes its 6px bottom padding, plus
  the links' own 10px top and bottom margins), x 1113.2 (10px into the item), 16px / 300 / `#4b4b6e`.
- The rebuild opens it on `:hover` and `:focus-within` (the trigger takes
  `tabindex="0"`), LEDGER 2026-12-15 "nav anchors".

### The phone menu (800px and narrower)

Breakpoint: `@media all and (max-width:800px)` (`pages/index.html:5`); 801 is
the desktop nav, 800 the phone one (measured).

- The links and logo leave the bar: `.navigation0h-d{display:none; ...
transform:translate3d(0,-100%,0)}`, and the nav is 40 tall. The
  hamburger `#navigation0-menu` is `display:inline-block`, 30 x 20.8 (three
  2px black `#000` lines, `.navigation0-menuicon>span`), at x 356 y 10 at 390
  (`right:4px; top:50%; margin-top:-10px`; the freeze caught a script-set
  `right:82px`, which LEDGER 2026-12-15 "mobile menu button" overrides).
  It is a checkbox `#navigation0-menuicon` plus `label`; `:checked` shows the
  panel and turns the lines into an X (`span[data-line="1"]` rotate 45deg,
  `[data-line="2"]` width 0, `[data-line="3"]` rotate -45deg).
- Open panel at 390 (measured): `.navigation0h-d` `display:block;
transform:none; min-height:100vh` (900), x 15.6 y 10 w 358.8; the links stack
  full width, 59 tall each (`font-weight:400`, `padding:0 0 20px`, `margin:0`;
  Vision 73.4, Amenities 132.4, Buildings 191.4, then the five buildings under
  it as a static list at 251.7, 310.7, 369.7, 428.7, 487.7, then Burbank 546.7,
  Contact 605.7). The Buildings sub-list is `position:static`, full width, white
  ground.

### Footer

Citations: `pages/3100-thornton/index.html:5`, selectors `.footer0*`;
`footer#footer0`.

- `.footer0{padding:50px 4%}`; `.footer0h` and `.footer0ul`
  `max-width:1280px; margin:0 auto`. Two `ul.footer0ul-sub.grid-2` columns of
  50% (`.grid-2{width:50%}`), top aligned. Below 600px (`@media (max-width:600px)`)
  `.grid-2{width:100%;display:block}`, so the columns stack.
- Left column: the 300px wordmark (`97cb21fb…png`, ratio 9.35673%) in a cell
  `padding:0 0 50px`; 78.1 tall.
- Right column, fourteen rows in this order (each row `footer0ulli`,
  `.footer0ullia{padding:4px 10px; letter-spacing:.5px; Montserrat 300;
16px/normal}` = 27 tall): `Leasing Team`; the 40px icon `bf56be7d…png` in a
  `padding:10px` cell (39 tall); `Todd Doney`; `213.613.3330`;
  `Todd.Doney@cbre.com`; `Lic. 00852254`; an empty `&nbsp;` row; `Doug Marlow`;
  `818.502.6707`; `Doug.Marlow@cbre.com`; `Lic. 00950434`; an empty row; `A Property
Within`; the 300px `The Burbank Portfolio` logo link
  (`https://www.theburbankportfolio.com/`, ratio 6.08622%, 28 tall).
  Measured at 1440: left column x 80 w 640, right column x 720 w 640, 391 tall,
  rows at y +0, +27, +66, +93, +120, +147, +174, +201, +228, +255, +282, +309,
  +336 and +363 from the column top (7650.4 on `/3100-thornton`).
- Colour: text `#004F73` (inherited from `.page0`); links `footer a{color:#000;
text-decoration:none}`.
- Footer height: 523 at 1440, 900, 801 and 800 (the column widths change, not
  the height); 617 at 390 (stacked: 78.1 + 391 + padding + 2 x 50).
- Live quirk, carried as is: Todd Doney's phone number is shown as
  `213.613.3330` and links to `tel:213.593.1360` (the other number,
  `818.502.6707`, matches its link). A content check should expect the
  mismatch on live, not call it a defect of the rebuild.
- The rebuild appends a privacy link as the last row of the right column
  (LEDGER 2026-12-15 "privacy link"): every page is 27px taller at 1440 than
  live, and every region from the footer down shifts by it.

### Fonts and root

`html` font-size 16px at every width (measured; no scaled root). Montserrat 300
and 600 are the only families (the home page's Google link asks for
`Montserrat:600,300,regular`); the rebuild self-hosts them (LEDGER 2026-12-15,
"no third-party hosts"). `body{overflow-x:hidden; width:100%}`; `.page0` is a
column flex box, `min-height:100vh`, colour `#004F73`, ground `#fff`.

### Interaction inventory (header and footer, 5)

1. Nav link hover underline (`.navigation0right .navigation0ullia:hover`).
2. The Buildings dropdown (hover on desktop; open as a static list in the phone
   menu).
3. The phone menu's hamburger (800 and narrower), checkbox driven.
4. Nav hash links `/#1`, `/#4`, `/#6`, `/#12` (scroll to a home band).
5. Footer tel, mailto and portfolio links.
