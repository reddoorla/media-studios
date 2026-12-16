## 3355-empire

`/3355-empire` on live against `/3355-empire` on the rebuild (the frozen `3355-empire` template).
Same page as 3100 Thornton minus its three interior bands, so this section cites
`## 3100-thornton` (section census, type ladder, container and grid rules, band
structure) and lists only what differs. Written 2026-12-15 from the capture
(`matching/spec/capture/pages/3355-empire/index.html`, stylesheet and markup on line 5)
and a Playwright read of live at 1440, 900, 834 and 390 on 2026-12-15 (slow 250
ms scroll first). Header and footer: see shared chrome.

### Section census

7 live bands (`page-block-0` to `page-block-6`; band 0 and band 3 have no text)
plus the header and footer, cut by 6 anchors into 7 regions. Anchors were checked
on live and on the deploy preview at 1440 and 390 by page-diff's rule (first
element in document order whose collapsed, lower-cased text starts with the
anchor): same element and y on both, in this order. The anchors are 3100's with
the band-4 caption and the cross-link pair swapped for this page's own.

| #   | region                                                  | live id                                           | anchor                         | y at 1440 | y at 390 |
| --- | ------------------------------------------------------- | ------------------------------------------------- | ------------------------------ | --------- | -------- |
| 0   | `top`: nav, band 0 (the hero), band 1's title and rule  | `navigation0`, `page-block-0`, `page-block-1` top | (none; above the first anchor) | 0         | 0        |
| 1   | band 1's three specification columns                    | `page-block-1`                                    | `Class A Office Building`      | 1087      | 647      |
| 2   | band 2, "Stacking Plan", and band 3 (the plan, no text) | `page-block-2`, `page-block-3`                    | `Stacking Plan`                | 1852      | 1696     |
| 3   | band 4, the exterior photo                              | `page-block-4`                                    | `Exterior`                     | 3010      | 2290     |
| 4   | band 5, the two linked buildings                        | `page-block-5`                                    | `3333 Empire3100 Thornton`     | 3924      | 2611     |
| 5   | band 6, "Come Be A Part Of It."                         | `page-block-6`                                    | `Come Be A Part Of It.`        | 4524      | 3611     |
| 6   | footer, from the first contact row                      | `footer0h`                                        | `Leasing Team`                 | 5174      | 4261     |

Notes on the anchors: `Exterior` is the band-4 caption; the cross-link anchor runs the
two labels together for the reason given in 3100's section (either label alone
resolves to the nav dropdown's link of that name).

Heights per band (live; 1440 / 900 / 834 / 390): b0 810 / 506 / 469 / 400; b1 972 / 1304 / 1304 / 1256; b2 207
at every width; b3 952 / 640 / 602 / 388; b4 904 / 651 / 607 / 311; b5 600 / 600 / 600 / 1000; b6 600 at every width;
footer 523 / 523 / 523 / 617. Page height 5647 / 5110 / 4991 / 4828.

### What differs from 3100 Thornton

- **Structure.** No Screening Room, FIT Health Club or Commissary bands: after the
  exterior band (`page-block-4`) comes the cross-link band (`page-block-5`, 3100's
  band 8) and the closing line (`page-block-6`, 3100's band 9). The cross-link
  band is the same 200px-padding, two `grid-2` cells of `block-ratio-50_00-400px`
  (600 tall at 1440, 900 and 834; 1000 at 390).
- **Hero.** Band 0 is the same `.block-ratio-56_25-400px` box (810 / 506 / 469 /
  400); photo `23b0f8a0…jpg`, `cover`, `center center`.
- **Specifications band gradient (band 1 ground).** `linear-gradient(rgb(75,159,180) 0%, rgb(132,188,180) 100%)` (mid blue to teal; the darkest of the five). (3100: `rgb(148,181,190)` to
  `rgb(204,224,238)`.) The rebuild darkens every stop under 4.5:1 for the white text
  (LEDGER 2026-12-15, "gradient grounds"): the live pair is the one to read here.
- **Specifications grid.** `data-spacing="20"` with `grid-3-400-s20` cells (`width:calc(33.3% - 13.33px); margin:0 20px 20px 0`): **three across only from 1599px up**, two across from 1199 to 1599 (`calc(50% - 10px)`; the 1440 viewport, so 2 + 1 and band 1 is about 970 tall), **one column below 1199** (900, 834 and 390 are all a single column, 1250 to 1300 tall). 3100's `grid-3-s60` gives three across at 1440 and two across at 900 and narrower.
- **Specifications text and icons.** "Class A Office Building", "172,000 total SF", "5 Stories"; the three icons are 252px wide.
- **Band 3 container padding.** `padding:40px 0 60px`, the cell `padding:20px 0 0`. (3100: `padding:0 0 60px`, the cell `padding:0`.)
- **Band 4 caption.** `.text6` "Exterior"; the photo's height is band 4's in the
  table above.
- **Band 5 cross-links.** left cell "3333 Empire" (chip `rgb(0,77,113)`, photo `center center`), right cell "3100 Thornton" (chip `rgb(148,181,190)`, photo `center center`). Labels, chip colours, photos and `background-position`
  are the page's own; the 20px arrows sit at `margin:-4px 200px 0 0` and
  `-4px 0 0 200px` as in 3100.
- The title's white is on a `span` inside `h1.block-title.text0` (the
  other four put `color:#fff` on the `h1`); text-wise the same ("Specifications"),
  and the probe reads it as a `span` at y 1014 against the others' `h1` at 1010.

Everything else (type ladder, containers, the footer, the effects) is as in 3100
Thornton. The two stylesheets of the five pages are the same rules in a different
order and with two grid classes (`grid-3-400-s20` here, `grid-3-s60` in 3100 and 3333); no other rule differs.
