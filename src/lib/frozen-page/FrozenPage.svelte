<script lang="ts">
  import { onMount } from "svelte";
  import { afterNavigate } from "$app/navigation";

  import { FILM_BAND, renderFrozen, FROZEN_ENHANCE_CSS } from "$lib/frozen-page/enhance";
  import { hydrateCarousels } from "$lib/frozen-page/carousel";
  import { hydrateFrozenMap } from "$lib/frozen-page/frozen-map";
  import { styleTag, type SlotValue } from "$lib/frozen-page/substitute";

  // A frozen page = the live page's own settled markup (byte-faithful layout,
  // 316 inline styles) with editable leaves tokenized. We inject the extracted
  // <style> and substitute the tokens with current content, so the
  // render matches the live site exactly while copy/images stay CMS-editable.

  interface FrozenSlot {
    key: string;
    kind: "text" | "image";
    text?: string;
    url?: string;
    alt?: string;
    width?: number;
    height?: number;
  }

  let {
    template,
    styleCss,
    slots,
  }: {
    /** Tokenized `<body>` inner HTML from the freeze (repo build artifact). */
    template: string;
    /** Extracted `<style>` block + reveal-force override. */
    styleCss: string;
    /** Content slots: image → resolved url, text → HTML-safe string. */
    slots: FrozenSlot[];
  } = $props();

  const values = $derived(
    new Map<string, SlotValue>(
      slots.map((s) => [
        s.key,
        s.kind === "image"
          ? { url: s.url, alt: s.alt, width: s.width, height: s.height }
          : { text: s.text },
      ]),
    ),
  );
  const html = $derived(renderFrozen(template, values));

  // Arm the scroll-reveal once the navigation has settled. On a client-side
  // move between pages this component mounts before the router scrolls the new
  // page to its top, so measuring in onMount read the old page's scroll
  // position: from the bottom of one building, nothing on the next was armed
  // (review round 3). afterNavigate runs after that scroll, and on first load.
  let revealObserver: IntersectionObserver | undefined;
  let revealArmed = false;
  afterNavigate(() => {
    if (revealArmed) return;
    revealArmed = true;
    const reduced =
      typeof matchMedia !== "undefined" && matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduced && typeof IntersectionObserver !== "undefined") {
      const io = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target as HTMLElement;
            io.unobserve(el);
            requestAnimationFrame(() => {
              el.classList.add("rd-fx-run");
              el.classList.remove("rd-fx-wait");
            });
          }
        },
        { rootMargin: "0px 0px -8% 0px" },
      );
      // Only elements FULLY below the viewport animate — anything partially
      // visible at load stays put (hiding it would blink: wait-class, then an
      // immediate IO reveal).
      const foldLine = window.innerHeight;
      for (const el of document.querySelectorAll<HTMLElement>(".block-effects")) {
        if (el.getBoundingClientRect().top > foldLine) {
          el.classList.add("rd-fx-wait");
          io.observe(el);
        }
      }
      revealObserver = io;
    }
  });

  // Progressive enhancement on the frozen markup (the bare frozen route owns
  // the whole document, so page-scoped document queries are safe here):
  // the sticky nav, the menu, the play button, the map and the slider. The
  // scroll-reveal is armed above, in afterNavigate: the freeze force-bakes
  // every `.block-effects` element visible (right for no-JS/SEO/reduced-
  // motion); with JS and motion allowed it re-arms a fade-up for elements
  // still below the fold, never above-fold ones, so nothing visible flashes.
  onMount(() => {
    const cleanups: (() => void)[] = [];

    // Sticky nav: the live site's runtime flips the `data-type="sticky"` nav from its
    // settled position:absolute to fixed once the page scrolls (measured on
    // the original: absolute at top, fixed + same white background after
    // scroll). The nav is out of flow either way, so the flip never shifts
    // layout.
    const stickyNav = document.querySelector<HTMLElement>('nav[data-type="sticky"]');
    if (stickyNav) {
      const pin = () => {
        stickyNav.style.position = window.scrollY > 0 ? "fixed" : "absolute";
      };
      pin();
      window.addEventListener("scroll", pin, { passive: true });
      cleanups.push(() => window.removeEventListener("scroll", pin));
    }

    // Mobile menu: the hamburger is a pure-CSS checkbox hack, so without
    // the live site's JS the overlay stays open after tapping an anchor. Close it on
    // any nav-link click.
    const menuToggle = document.querySelector<HTMLInputElement>('input[id$="-menuicon"]');
    if (menuToggle) {
      const closeMenu = (e: Event) => {
        if ((e.target as HTMLElement).closest("a")) menuToggle.checked = false;
      };
      document.addEventListener("click", closeMenu);
      cleanups.push(() => document.removeEventListener("click", closeMenu));
    }

    // The hero's play button links to the film's band (enhance.ts
    // `linkPlayButton`); with JS, start the film once the page lands there.
    const play = (e: Event) => {
      if (!(e.target as HTMLElement).closest("a.rd-play")) return;
      document
        .querySelector<HTMLVideoElement>(`#${FILM_BAND} video`)
        ?.play()
        .catch(() => {});
    };
    document.addEventListener("click", play);
    cleanups.push(() => document.removeEventListener("click", play));

    cleanups.push(() => revealObserver?.disconnect());

    // The Burbank map, drawn with MapLibre into the freeze's map mount, and
    // its legend chips (frozen-map.ts).
    cleanups.push(hydrateFrozenMap());

    // A frozen slider's arrows and auto-advance (carousel.ts, the shared
    // pipeline's). Media Studios has none, so this binds nothing here.
    cleanups.push(hydrateCarousels());

    return () => {
      for (const fn of cleanups) fn();
    };
  });
</script>

<svelte:head>
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted freeze-emitted style block (build-time, no user input) -->
  {@html styleTag(styleCss + FROZEN_ENHANCE_CSS)}
</svelte:head>

<!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted freeze template; tokens substituted for CMS content -->
{@html html}
