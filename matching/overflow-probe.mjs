#!/usr/bin/env node
// Column-relative overflow probe (the fleet brief's done-when 3: the Tower's
// first probe checked only the viewport and missed "INNOVATIVE" running under
// the panel beside it). For every text node on the page it measures the text's
// own box against the content box of the nearest grid cell, block container or
// section that holds it, and against the viewport, at every width asked.
//
//   node matching/overflow-probe.mjs <base-url> [paths…] [--from 680 --to 1010 --step 10]
//
// Prints one line per (width, path) with text past its column, and exits 1 if
// there is any. Run it on live and on the build: a line both share is live's
// own layout, carried as live has it unless the fleet brief lists it as a patch.

import { chromium } from "playwright";

const args = process.argv.slice(2);
const opt = (name, dflt) => {
  const i = args.indexOf(name);
  return i >= 0 ? Number(args.splice(i, 2)[1]) : dflt;
};
const from = opt("--from", 680);
const to = opt("--to", 1010);
const step = opt("--step", 10);
const [base, ...paths] = args;
if (!base) throw new Error("usage: overflow-probe.mjs <base-url> [paths…]");
const pages = paths.length ? paths : ["/"];

const browser = await chromium.launch({
  args: process.env.HTTPS_PROXY
    ? [`--proxy-server=${process.env.HTTPS_PROXY}`, "--proxy-bypass-list=localhost;127.0.0.1"]
    : [],
});
let found = 0;
for (const path of pages) {
  const page = await browser.newPage({ viewport: { width: to, height: 900 } });
  await page.goto(base + path, { waitUntil: "networkidle", timeout: 90_000 });
  for (let w = from; w <= to; w += step) {
    await page.setViewportSize({ width: w, height: 900 });
    await page.waitForTimeout(150);
    const over = await page.evaluate(() => {
      const COLUMN = ".cagriditem, .blockcontainer, section, footer, nav";
      const out = [];
      const vw = document.documentElement.clientWidth;
      const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      for (let n = walker.nextNode(); n; n = walker.nextNode()) {
        const text = n.textContent.trim();
        const el = n.parentElement;
        if (!text || !el || !el.checkVisibility?.({ visibilityProperty: true })) continue;
        const range = document.createRange();
        range.selectNodeContents(n);
        const r = range.getBoundingClientRect();
        if (r.width === 0) continue;
        const col = el.closest(COLUMN);
        let right = vw;
        if (col) {
          const c = col.getBoundingClientRect();
          const cs = getComputedStyle(col);
          right = Math.min(vw, c.right - parseFloat(cs.paddingRight) - parseFloat(cs.borderRightWidth));
        }
        const past = Math.round(r.right - right);
        if (past > 1) out.push(`${past}px past ${col ? "its column" : "the viewport"}: "${text.slice(0, 40)}"`);
      }
      const sideways = document.documentElement.scrollWidth - vw;
      if (sideways > 0) out.push(`page scrolls sideways by ${sideways}px`);
      return out;
    });
    for (const line of over) console.log(`${w} ${path} ${line}`);
    found += over.length;
  }
  await page.close();
}
await browser.close();
process.exit(found ? 1 : 0);
