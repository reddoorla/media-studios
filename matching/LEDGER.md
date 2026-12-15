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
