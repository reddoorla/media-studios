# Media Studios: launch handoff

For the operator. Everything below came up while porting mediastudiosburbank.com off its Blux site, and is the client's, the operator's or Worthe IT's to answer. Nothing here was "fixed" in the port: the site carries the live copy as written, apart from the short list of patches in `matching/LEDGER.md`.

Preview: https://media-studios.netlify.app (production deploy of `main`). Prismic repository: `media-studios`.

## What an editor gets in Prismic

Each of the six live pages is the live page's own markup and stylesheet, frozen, with its words and pictures filled from a **`frozen_page` document** (operator, 12-14, home base `decisions/2026-12-14-2209-p1-145-switch-to-frozen-page.md`): `home` for `/`, and `3100-thornton`, `2255-ontario`, `2233-ontario`, `3333-empire` and `3355-empire` for the five buildings. Each entry in a document's slot list is one text or one image on the page, in page order.

- **Each page carries its own copy of the nav and footer.** Changing the leasing team's phone number means changing it in all six documents. Live's builder kept them per page too, and one shared slot set would have meant a second document type; the PR names this choice.
- **Text is plain.** Bold, italics, links and lists typed into a slot are not shown, and a second paragraph joins the first. A slot left empty keeps its line (it renders as a blank line, as on live).
- **Images:** the alt text is the image field's own (written for review: question 6 below). The amenity icons beside their labels, the outline building drawings beside the specification labels, the two rules and the prev/next arrows are decorative and silent whatever alt they carry.
- **Not editable in Prismic:** the two email addresses and the numbers the two phone links dial (the slots change only the text shown); the links' targets; the nav's band links.
- **Three slots show nothing.** The home page's map band carries two text slots from live's dead Google map ("Oops! Something went wrong." and its message) and a hidden font-measuring string Google's script left in the page ("BESbswy"). The port draws its own map, so none of the three renders. Editing them changes nothing a visitor sees.
- **Two films on the home page, each its own slot.** The band's film is the `<video>` slot in page order; the hero's film, which live's play button opens, is the last slot, `rd.hero-film`. Each holds a media URL: to replace a film, upload the new file to the media library and paste its URL. While `rd.hero-film` is empty, the hero's play button goes to the band's film instead.
- A Prismic publish rebuilds the site through the Netlify build hook; the change is live a few minutes later.

## Questions for the client

1. **Todd Doney's phone number disagrees with itself.** The footer shows `213.613.3330`, but the link dials `213.593.1360`, on every page. The port carries both as they are. Which is right?
2. **3,200,000 or 3,100,000 SF?** "A Property Within" says the Burbank Portfolio is "13 buildings … 3,200,000 SF" here, as on the Tower and the Pinnacle, but the Pointe's site says 3,100,000 SF.
3. **"5 STORIEs" on 3333 Empire.** The specification reads `5 STORIEs`, where the other buildings read `4 Stories`, `5 Stories`, `3 Stories`. Carried as written.
4. **The privacy policy names Reddoor for now.** `/privacy` gives the legal name **Reddoor Creative**, contact **info@reddoorla.com**, because the live site names no owner and no privacy contact (the operator's answer for the Tower, home base `decisions/2026-12-13-0059-p1-145-tower-privacy-values.md`). Worthe should give the entity and contact it wants named.
5. **Do the films need captions?** Neither of the home page's two films (the band's, and the hero's that its play button opens) has captions, on the live site or here.
6. **Alt text for review.** Every image that shows something has alt text written from what it shows (`scripts/seed/alt-text.json`, each marked `clientReview`); the two broken live images below have none, and the decorative ones (icons beside their labels, outline drawings, rules, arrows, and the hero's play glyph, whose link is named "Play video") are silent. Four were written unsure: the external-link icon beside the health club (`602836d6`), the favicon (`6dea78e5`), the stacking plan that 3333 and 3355 Empire both show (`ce587f4e`, the same file on both: is one of them the wrong plan?), and `4f21a4c9`. The Coffee Shop photo's file name says "Coffe"; the image itself reads "THE COFFEE SHOP".
7. **Meta descriptions.** Live has none and an empty `og:description`. Drafts from each page's own words, for the client to accept or rewrite (none is set yet):
   - `/`: "Media Studios is a 19-acre, landscaped entertainment and media campus in Burbank, designed for today's sophisticated tenant."
   - `/3100-thornton`: "3100 Thornton at Media Studios, Burbank: a 4-story, 199,000 SF Class A office building."
   - `/2255-ontario`: "2255 Ontario at Media Studios, Burbank: a 5-story, 218,000 SF Class A office building."
   - `/2233-ontario`: "2233 Ontario at Media Studios, Burbank: a 3-story, 97,000 SF Class A office building."
   - `/3333-empire`: "3333 Empire at Media Studios, Burbank: a 5-story, 195,000 SF Class A office building."
   - `/3355-empire`: "3355 Empire at Media Studios, Burbank: a 5-story, 172,000 SF Class A office building."

## What looks different from live, and why

- **The band grounds are darker.** Every coloured band on the site is a gradient behind white text, and most are pale: white on the specifications bands' light end is 1.36:1, where AA asks 4.5:1. Each pale stop is darkened, hue kept, just far enough for white to reach 4.5:1 (the operator's 12-10 answer for the Tower's grounds: darken the light end). On the building pages the specifications band goes from pale blue to mid blue. Evidence screenshots: home base `plans/2026-12-10-p1-145-tbp-blux/evidence/`.
- **Two text colours are darker:** the map list's "Visit Website" links (live `#98abb9`, 2.37:1) and the building pages' blue body text (live `#4b9fb4`, 3.04:1), and the map's inactive legend chips (white on `#919fad`, 2.70:1).
- **The map works.** Live calls Google's retired KML layer and shows the wrong place with no pins. The port draws the same eight layers with MapLibre, and its four legend chips switch the logo panels below it.
- **A Privacy link** closes the footer's contact column.
- **The hero's play button opens the hero's own film**, as live's does: a second film, not the one in the band lower on the page, in a full-screen white overlay with its controls, closed by the close button at the top right or by Escape. Two differences from live. The address bar does not change while it is open (live adds `?overlay-open=1&overlay-url=…`). With JavaScript off the button is a link to the film's file; Prismic's media host sends it as a download (24MB), so the visitor gets the right film as a file rather than in the page. Live's button does nothing without JavaScript. (Until 12-16 the port sent this button to the band's film, which is a different film.)
- **Building tiles and "next building" bands are real links**, so they also work from the keyboard and without JavaScript; live's are clickable only through its script.
- **The Buildings menu opens from the keyboard and without JavaScript**, and the nav's Vision, Amenities, Burbank and Contact links go to the home page's bands from a building page, as live's script does.

## Findings on the live site (for the client's information)

- **Two images were broken on the live site for a while, and are back.** `bf56be7d…png` (the double rule under section headings and in the footer) and `f4d5a5fe…png` (the Burbank Portfolio logo under "A Property Within" and in every footer) answered HTTP 403/500 from both of Blux's hosts when the port was captured, so the port first left them empty. On 2026-12-22 Blux served both again. The port now ships its own copies (`static/brand/`), which show wherever the Prismic slot is empty; an image added in Prismic replaces them.
- **Four images are served only as renditions.** Their originals (on the Pinnacle's Blux uuid) answer 403, so the port uploaded the largest rendition live serves.
- **The live site's analytics tag is dead.** Its only tag is `UA-67566170-3`, a Universal Analytics property Google shut down in 2024. The port ships no analytics; a GA4 property is a launch decision (runbook step 7).
- **`/robots.txt` answers 404 on live**, and the apex, `www` and `http://` all answer 200 with the same page (duplicates). The port ships a real `robots.txt` and a sitemap; the apex becomes primary at launch.

- **Live's film overlay has an invisible "CLOSE" label.** Beside the black close icon at the top right, live draws the word CLOSE in white on the overlay's white ground, so no visitor can see it. The port keeps the black icon and leaves the label out.

## Turso

Row `media-studios`: `git_repo` is filled (`reddoorla/media-studios`). The operator sets on the dashboard: `status` `building`, `netlify_id` `bfdfca7d-3a3c-4eb8-bd93-acb942fe469b`; `url` stays `https://www.mediastudiosburbank.com/` until launch. The row's `maintenance_freq` reads `Yearly`; the fleet default for a launching site is Quarterly, a launch-time field (left as it is).

## DNS for batch 2

Worthe IT makes these changes in Cloudflare (the account shared with worthe.com), asked by the operator through Tim. No agent sends the request. Read on 2026-12-15: the apex has two A records (`54.214.2.207`, `54.214.8.151`, Blux's), `www` is a CNAME to `h.blux.com`, and there is no MX.

1. Remove every A, AAAA and CNAME record on the apex `mediastudiosburbank.com` and on `www`.
2. Add:

| Name                             | Type  | Value                       | Proxy                                                 |
| -------------------------------- | ----- | --------------------------- | ----------------------------------------------------- |
| `mediastudiosburbank.com` (apex) | A     | `75.2.60.5`                 | DNS only (grey), so Netlify can issue the certificate |
| `www`                            | CNAME | `media-studios.netlify.app` | DNS only (grey)                                       |

The apex becomes the primary address and `www` redirects to it (fleet rule). Read A, AAAA, MX and TXT before and after, for the launch notes. Blux stays paid and untouched until the switch, as Tim offered.

## Fonts

None to report: Montserrat only (SIL Open Font License), self-hosted. Live loaded it from Google Fonts; the port asks Google for nothing.
