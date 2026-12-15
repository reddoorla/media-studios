# Deviations / masks / floors ledger

Append-only, and written at the moment a decision is made — not reconstructed at
the end of a round, when the reason has already been lost. An entry is never
edited to be right: a later entry corrects an earlier one and says which.

Every entry in `matching/floors.mjs` and `matching/census-deviations.mjs`, and
every mask in `matching/harness.json`, needs a line here. Without one the gate
has been quietly widened and nothing records who widened it, or why.

- [deviation | floor | mask | a11y | patch | instrument] `<region or selector>` — what differs, why
  it is accepted, and the evidence: a spec citation, a census row, a gate run.

## 2026-12-15, the six frozen pages (P1-145, branch `claude/frozen-pages`)

Every patch below is a render-time repair in `src/lib/frozen-page/enhance.ts`
(markup) or its `FROZEN_ENHANCE_CSS` (style). The committed templates stay as
`reddoor-maint blux freeze` wrote them. Live measurements were taken on
https://www.mediastudiosburbank.com on 2026-12-15 with Playwright.

- [patch] no third-party hosts — the freezes carry live's Google Fonts `<link>` in the body (all six) and, on `/`, live's dead Google map as it renders: a grey ground holding Google's error box, whose icon is an `<img>` on `maps.gstatic.com`. `dropGoogleFonts` removes the link (Montserrat is self-hosted) and `emptyMapMount` empties `#burbank_map`, as the Tower's PoC mount is. The CSP also drops `fonts.googleapis.com` and `fonts.gstatic.com`. Tested on every template (`enhance.test.ts` "asks no other host for anything").
- [patch] the map — `#burbank_map` draws the eight Burbank layers with MapLibre (`frozen-map.ts`, the Tower's), its own placemark `Media Studios North` highlighted. Live calls Google's retired KML layer and sits on the wrong place with no pins. The four legend chips switch the four logo panels under the map (live: item 0 shown, items 1-3 at height 0 at 1280 and 390).
- [patch] nav anchors — live's nav links are `/#1`, `/#4`, `/#6`, `/#12`, and its script scrolls the home page to that band from any page (measured: "Vision" on `/3100-thornton` goes to `https://www.mediastudiosburbank.com/#1`). The freeze wrote them `#page-block-N`, same-page; `homeNavAnchors` makes them `/#page-block-N`, which works from every page without JS.
- [patch] nav anchors — the "Buildings" item's five links open only from live's script, on hover of a bare `<div>`, so without JS, and from the keyboard ever, they could not be reached. `focusableSubnav` gives the trigger `tabindex="0"`; CSS opens the list on `:hover` and `:focus-within`, where live's script puts it (measured at 1280 and 900: left at the trigger's left edge, 10px into the item; top at the trigger's bottom, 48.9px; white ground), and as a static list under "Buildings" in the open phone menu (measured at 390: `position: static`, full width).
- [patch] anchor landing — bands take `scroll-margin-top: 70px` (40px at 800px and narrower). Live lands "Amenities" at 68px at 1280, under the 70.4px nav's last 2px; 70 clears it.
- [deviation] phone pages' top padding — live's script pads the page by its nav's height when the page loads: 40px at 800px and narrower, 70px from 801 (measured at 320, 500, 700, 790, 800, 801, 810, 850, 900, 1000). The freeze baked the desktop 70px into `.frozen-root`, so every phone page sat 30px low. CSS restores 40px at 800px and narrower. After it, every band's top and height match live at 390 and 1280 on `/` and `/3100-thornton`, and at 1280 on `/3333-empire`.
- [deviation] mobile menu button — the freeze caught live's script-set `right: 82px`; live's served markup and settled state at 390 are `right: 4px; top: 50%; margin-top: -10px` (x 356, y 10). Open, live moves it to `top: 10px; margin-top: 0`; the checkbox's `:checked` does it here.
- [a11y] gradient grounds — all seven gradient grounds sit behind white text, and most are pale: white on their stops measured 1.36:1 (`#cce0ee`) to 3.39:1 (`#4b94b4`), where text sits as low as 1.71:1 (3333 Empire's "Class A Office Building"). Each stop under 4.5:1 is darkened, hue and saturation kept, in 0.5% lightness steps to the first shade at 4.5:1 (`darkenLightGrounds`; the operator's 12-10 answer for the Tower: darken the light end). Both ends are pale on the specifications bands, so both darken: those bands go from pale blue to mid blue. A gradient probe reading each text node's ground at its own height found none under AA after it, at 1280 on all six pages and at 390 on `/` and `/3100-thornton`.
- [a11y] text colours — links (`a{color:#98ABB9}`, 2.37:1 on white; the map list's seven "Visit Website") become `#607a8d`, and the building pages' `.text6` (`#4B9FB4`, 3.04:1) becomes `#3c7f90`: the first shade of each at 4.5:1. axe: 24 serious `color-contrast` findings before, 0 after (1440, 1280, 900, 390; all six pages and `/privacy`).
- [a11y] map chips — inactive legend chips are white on `#919fad` live (2.70:1); `#667789` (4.60:1), the same blue-grey darkened.
- [patch] privacy link — appended as the last item of the footer's contact column, in its own markup. Every page is 27px taller at 1280 for it.
- [patch] alt text — every image slot takes its alt from `scripts/seed/alt-text.json` (105 entries); decorative icons beside their own labels are silent. The footer's portfolio link, whose logo live never serves, is named "The Burbank Portfolio".
- [patch] meta title — `Media Studios` for `/` and `<building> | Media Studios` for each building; live gives "Home - Media Studios".
- [patch] favicon — live's own (`6dea78e5`), from the capture: live links a w:96 and a w:192 rendition and both are the same 64×64 file.
- [instrument] overflow — `matching/overflow-probe.mjs`, column-relative: every visible text node against the content box of its grid cell, block container or section, every 10px from 680 to 1010 and every 40px from 320 to 1440, on all six pages. Proven on a planted control first (a 60px "INNOVATIVE" in a 200px cell: 178px past its column, exit 1). Live: 0 lines. The build: 0 lines, so this site needs none of the Tower's headline fits.
- [instrument] `scrollPageTime` 250 is kept from the Tower's harness; `refMark` is live's Blux site uuid `d6773db8-a3b2-45f4-97f9-d7d28d85d2b8` (5 times in live's `/`, absent from the build).
- [deviation] no slider — Media Studios has none (no `.caslider` in any freeze; `carousel.test.ts` "this site's artifacts"). The Tower's slider CSS is not carried.
- [instrument] capture pages — every `<script>` body in `matching/spec/capture/pages/*.html` is emptied (tags and `src` kept), the operator's pick on 12-15: CodeQL scanned Blux's runtime there as this repo's code (15 high `js/xss-through-dom` alerts on reddoorla/media-studios#5). The reference stays byte-for-byte live's markup and styles; each page's `savedSha256` in `manifest.json` is now of the committed page, with a `scriptsEmptied` note.

## 2026-12-15, review round 1 on #5 (corrections and additions)

The entries above stand as written; these correct and complete them.

- [patch] data-link tiles — live's tiles and "next building" bands are `<div data-link="…">`, which live's script turns into a click to the target (`DOM().find("div[data-link], section[data-link]")…onclick`). With the script gone they were dead on every page: a pointer cursor, no navigation, nothing for the keyboard (review round 1, lens A). `linkDataLinks` gives each outermost `data-link` element a real link as its first child, stretched over it by CSS (`.rd-datalink`, `position:absolute; inset:0`; every such element is already `position:relative` on live), named after its target as the tile shows it ("2255 Ontario", "TBP FIT", "The Burbank Portfolio"). It works without JS. 31 `data-link` elements, 17 outermost: 7 on `/`, 2 on each building page.
- [patch] repairs run on the template — corrects the entry header above ("render-time repairs"): every repair now runs on the freeze's template before slot values are substituted (`renderFrozen`), except `namePortfolioLink`, which needs the logo's alt. Run after substitution, `rewriteCfEmails` turned slot text holding an email-protection href into markup, and `darkenLightGrounds` rewrote colours an editor typed (review round 1, lens A, reproduced).
- [patch] alt text — corrects "decorative icons beside their own labels are silent" above: until this round that held only for the five amenity icons that shared the Tower's slot keys. Decoration is now read from the record itself: a tag whose `data-media` file is `decorative: true` in `scripts/seed/alt-text.json` is silent whatever alt its field carries (the amenity icons, the outline drawings, the rules and the arrows, on all six pages).
- [patch] Cloudflare email decode (`rewriteCfEmails`) — kept from the shared pipeline; it matches nothing in these six templates (live's two leasing emails are plain `mailto:`), and now cannot reach slot text.
- [patch] menu toggle name — `nameMenuToggle` names the phone menu's checkbox "Menu" (axe `label`).
- [patch] main landmark and skip link — `markMainLandmark` gives `#page-content` `role="main"` and `tabindex="-1"`; it is the layout's skip-link target. Live has no `<main>`.
- [patch] map glyph — the legend chips' plus/minus is centred relatively (`top:calc(50% - 7px)`); live's `top:10px` centres it only on a 34px chip.
- [patch] preflight revert — Tailwind's preflight is reverted inside `.frozen-root` (`@layer frozen-ua{… all:revert}`, ordered after Tailwind's four layers), and the starter's `html` rule's `scrollbar-gutter`, `scroll-padding-top` and `line-height:1.5` are set back to live's (`auto`, `0`, `normal`), from the Tower.
- [patch] sticky nav and reveal — `FrozenPage.svelte` flips the sticky nav to `position:fixed` once the page scrolls, as live's runtime does, and re-arms the fade-up for `.block-effects` below the fold (JS and motion only), from the Tower.
- [deviation] no slider — completes the entry above: the slider's CSS is not carried, but `carousel.ts` is, with the rest of the shared pipeline (the fleet brief: copy it whole); it binds nothing here.
- [patch] hero play button — live's play glyph over the home hero (`data-expand-item-ref="0"`) opens the film in an overlay from live's script; here it did nothing (review round 1, lens B). `linkPlayButton` links it to the film's own band (`#page-block-7`), where the same film plays in place; with JS, `FrozenPage.svelte` starts the film on the click. A design invention: no overlay. Listed in the PR.
- [deviation] mobile menu button, open — completes the entry above: the `:checked` rule now carries `!important`, because the button's inline `top:50%` outranked it and the open menu's close button sat at mid-screen (410px at 390×800, 294px at 320×568; live 10px). After the fix, 10px at both.
- [patch] Buildings list layout — live's script makes each item a left-aligned block on one line; measured on live at 1280: a 133×230 list. The freeze's `text-align:right` nav and inline-block items gave 93×325, every name in two lines. Desktop CSS sets `text-align:left` and block, unwrapped items: 133×230 at 1280, live's.
- [deviation] scroll behaviour — live computes `scroll-behavior:auto`; the starter's `html` rule (and the Tower's motion-gated `smooth`) smoothed it. Set back to `auto`.
- [deviation] reveal on scroll — lens B read the 18px rise of below-fold content as a layout shift that live lacks. Live does it too: its `.block-effects` start at opacity 0, `translateY(25px)` and settle on scroll (measured 2026-12-15 on `/3100-thornton` at 1280: 0 → 1, 25px → 0 within 1.5s). Kept, as the Tower's.

## 2026-12-15, review round 2 on #5

- [a11y] images that hold a link — an element whose background image has alt text normally becomes `role="img"`; when it holds one of round 1's links (a `data-link` tile, the hero under its play button) the alt now goes on an empty `<span role="img">` child instead, because an image's content is presentational and the link inside it was hidden (axe `nested-interactive`, serious, on every page; review round 2, lens A).
- [a11y] the hero's play glyph (`a73600fd`) is decorative in `scripts/seed/alt-text.json`: the link laid over it is named "Play video", and the glyph said it a second time.
- [patch] client-side navigation between buildings — the building route keys its page on the template, so `FrozenPage`'s bindings (sticky nav, menu, reveal, map) bind to the new page's markup; after a band took a visitor to the next building, the nav scrolled away (review round 2, lens A, reproduced).
- [patch] open phone menu's links — live's script swaps the nav links to their `-m` classes when the menu opens (weight 400, 20px padding, no margin, block); `FROZEN_ENHANCE_CSS` gives the frozen links those styles in the open menu and at 800px and narrower. Missing from the entries above (review round 2, lens C).
- [patch] keyboard focus — visible focus rings on the menu button and the Buildings trigger (`2px solid #004f73`), and the menu checkbox leaves the tab order above 800px, where its menu is hidden. Missing from the entries above.
- [patch] the phone menu closes on a nav link click (`FrozenPage.svelte`), as live's does; the checkbox alone left it open over the page. Missing from the entries above.
- [a11y] tile focus ring — the overlay links' focus is a white ring inside a dark one (`3px #fff` outline, `6px #004f73` inset shadow), so one clears 3:1 on any ground; the dark ring alone measured 1.48:1 on the home page's teal Buildings band and 1.79:1 on the hero (review round 2, lens B). Live has no keyboard access to these.
- [patch] open phone menu rows — each link is a block filling its row, as live's (live 359×59 at 390; here it was the text alone, 88×59), and the page under the open menu does not scroll (`body:has(#navigation0-menuicon:checked){overflow:hidden}`; live's script sets `overflow:hidden`). Review round 2, lens B.
- [patch] Buildings list hover — the nav's hover underline (`.navigation0right .navigation0ullia:hover`, a border and a line 4px below) is kept off the list's items: live's script moves the list out of the nav, so the rule never reaches them there.
- [deviation] 2233 Ontario's hero crop — live's builder serves the top 1920×1000 of the 1920×1080 photo (`data-opt="crop:1920x1000x0x0"`, framed `center top`); Prismic's CDN takes the same crop as `rect=0,0,1920,1000`, added at render for any tag with a `data-opt` crop. Without it the hero showed about 8% more width and 80 more rows (34% of the band's pixels differed, against 0 to 4% on the other heroes).
- [deviation] `html` font stack — the starter's `html` font stack computes on the root where live computes the browser default; `body` is Montserrat on both, so no text changes (lens B, nit). Carried.

## 2026-12-15, review round 3 on #5

- [a11y] tile focus ring — corrects "so one clears 3:1 on any ground" above: on a tile with a dark caption bar (the 3333 Empire tile on `/2233-ontario` and `/3355-empire`) the dark ring sat on the bar, `rgb(0,77,113)`, and the white one on the white page, about 1.0:1 each. Now white, dark, white, all inside the tile (`3px #fff` outline, then `6px #004f73` and `9px #fff` inset shadows), so a white-on-dark or dark-on-light edge shows on any ground.
- [deviation] 2233 Ontario's hero crop — corrects "added at render for any tag with a `data-opt` crop" above: the fixed rect also replaced a crop an editor sets in Prismic, and cut the top-left corner from a larger photo (review round 3, lens A). The crop is now counted against the tag's `data-size` and scaled to the image's real size; a url that already carries `rect` is left alone; an unknown size, or a crop that would not fit, leaves the photo uncropped. The published 1920×1080 hero still gets `rect=0,0,1920,1000`.
- [patch] open phone menu rows — the nav's hover rule (a border and a line 4px below) is off at 800px and narrower, as on live's `-m` links; round 2's full-width rows had stretched it into a double rule across the screen.
- [patch] Buildings list on hover — the rows keep their transparent border, so the row below no longer rises 1px.
- [a11y] building tiles — the caption bar inside a named tile link is `aria-hidden`, and home's five drawn building names (`*-stacked.png`) are decorative in `scripts/seed/alt-text.json`: each tile's link already names its building, and a screen reader heard the name twice.
- [patch] sticky nav and reveal — the reveal is armed after a navigation settles (`afterNavigate`), not on mount: after a band click from the bottom of one building, the next one's bands were measured at the old scroll position and none was armed.

## 2026-12-15, review round 4 on #5

- [a11y] building tiles — corrects round 3's line above in two ways. The caption bar sits beside the tile's link, inside the tile, not inside the link (the link is an empty overlay). And round 3 hid only bars the builder had also marked `data-link`; 2255 Ontario's two bars are not, so both its tiles still read their names twice (round 4, lens B). Now every named photo tile's caption block (`<id>-item-0`, `blocks1`) is hidden, whatever its attributes. The caption is editable in Prismic, but the link's name is the fixed name of the building it goes to; on all five pages today the two are the same.
- [a11y] tile focus ring — the TBP FIT link on `/` is its 20×21px icon alone, and the 9px of inset rings covered it; that link's white and dark rings are drawn outside it instead.
- [patch] client-side navigation — the home route is keyed on its data too, so a preview refresh that changes only its slots rebinds the sticky nav and the menu.

## 2026-12-15, P5 gate on the deploy preview of `8ddecf0`

The gate (`gate.sh`, 1440/900/834/390, all six pages, threshold 0.1, no masks) fails only on these, every one recorded above or here:

- the darkened gradient grounds: home's "FUEL YOUR EVERYDAY" band (44 to 47% of its pixels) and each building's specifications band ("Class A Office Building", 81 to 89%), the [a11y] gradient grounds line;
- home's map band ("Be part of the community", 84 to 88%), the MapLibre map;
- the footer, 5.7% taller at 834 and up (4.8% at 390, under the 5% limit), the [patch] privacy link.
- [floor] building heroes (`top`, 15 to 31% of pixels, mean dE 5 to 12) — the same original photo, framed identically, re-encoded by Prismic's image CDN (`auto=format,compress`) where live's builder serves its own resize: at 1:1 the preview's is a little sharper and more saturated, neither has artifacts the other lacks. Home's hero passes. Not a defect; any photo an editor replaces goes the same way.
- [instrument] home's film at 390 ("A Property Within", 32.9%) failed once, on the first run: the capture caught the video before its first frame was drawn (white, against live's black). Both sides load it fully (`readyState` 4) at 390 and 1440, and a second run of `home` passed there.
- [patch] image widths — each Prismic image is asked for at its tag's `data-size` (`w=<n>`), the width live's builder serves it at, unless the original is no wider or the url already names a width (an editor's crop). Prismic's CDN otherwise sends the original: 3100 Thornton's page sent a 3.1MB photo to a phone, and Lighthouse mobile performance read 75 against live's 94 (LCP 17s against 2.6s); 3333 Empire 75 against 93, 2255 Ontario 82 against 95. Live goes narrower still on a phone (`w:600`); a background in an inline style cannot choose by viewport, so the preview stops at `data-size`.
