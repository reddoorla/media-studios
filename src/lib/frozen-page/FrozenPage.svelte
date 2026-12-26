<script lang="ts">
  import { onMount, tick } from "svelte";
  import { afterNavigate, refreshAll } from "$app/navigation";

  import Modal from "$lib/components/Modal.svelte";
  import {
    FILM_BAND,
    heroFilmUrl,
    renderFrozen,
    FROZEN_ENHANCE_CSS,
  } from "$lib/frozen-page/enhance";
  import { hydrateCarousels } from "$lib/frozen-page/carousel";
  import { holdSection } from "$lib/frozen-page/hold";
  import { startBandFilmAtZero } from "$lib/frozen-page/band-film";
  import { SERVER_MARKUP } from "$lib/frozen-page/markup";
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
    /** Tokenized `<body>` inner HTML from the freeze (repo build artifact).
     *  A placeholder while the first page hydrates (markup.ts). */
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

  // The home hero's own film, opened over the page from its play glyph, as
  // live's script does (enhance.ts `linkPlayButton`): a full-screen white
  // sheet, the film with its controls, a close button and Escape. It is
  // Modal's native <dialog>: Escape closes it even with focus inside the
  // film's own controls, which no page key listener hears (review round 1,
  // lens A), and the page behind cannot scroll. Focus moves to the film and
  // goes back to the glyph on close; the film stops.
  const heroFilm = $derived(heroFilmUrl(values));
  let filmOpen = $state(false);
  let filmEl: HTMLVideoElement | undefined = $state();
  let playLink: HTMLElement | null = null;
  // Focus the film once the dialog is open: showModal() lands on its first
  // focusable, the close button, and Svelte keeps no `autofocus` attribute
  // for Modal to find.
  $effect(() => {
    if (!filmOpen || !filmEl) return;
    const film = filmEl;
    void tick().then(() => film.focus());
  });
  function closeFilm() {
    filmEl?.pause();
    filmOpen = false;
    // After the dialog has closed: while it is open the page behind is inert
    // and the glyph cannot take focus (review round 2, lens A). Safari does
    // not focus a link on a click, so the native restore may have nothing.
    void tick().then(() => playLink?.focus());
  }

  // When the server's HTML is not what Svelte wrote (a proxy that strips
  // comments, an extension's own element), hydration gives up, clears the page
  // and draws it again from the props, which hold only the placeholder. Load
  // the page's data again: `data-hydrated` is set by now, so this time the
  // template comes with it, and the route's `{#key}` starts this component over.
  afterNavigate(() => {
    if (template === SERVER_MARKUP && !document.getElementById("page-content")) void refreshAll();
  });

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

    // A link opened straight to a section lands on it (hold.ts). First, so it
    // sees where the browser put the page before the rest moves anything.
    cleanups.push(holdSection());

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

    // The hero's play button: with the hero's film in its slot, open it in
    // the overlay instead of following the link to its file. Without one the
    // button links to the film's band (enhance.ts `linkPlayButton`); start
    // that film once the page lands there.
    const play = (e: MouseEvent) => {
      const link = (e.target as HTMLElement).closest<HTMLElement>("a.rd-play");
      if (!link) return;
      // A new tab or window, or a download, is the visitor's own choice.
      if (e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (link.hasAttribute("data-rd-film") && heroFilm) {
        e.preventDefault();
        playLink = link;
        filmOpen = true;
        return;
      }
      document
        .querySelector<HTMLVideoElement>(`#${FILM_BAND} video`)
        ?.play()
        .catch(() => {});
    };
    // Capture phase: SvelteKit's router listens on <html> as the click
    // bubbles, and took the film's link for a navigation away; the default
    // prevented after it left the router believing it was navigating, so it
    // skipped the next page's `beforeNavigate` (review round 1, lens A).
    // Caught first, the click arrives at the router already prevented.
    document.addEventListener("click", play, true);
    cleanups.push(() => document.removeEventListener("click", play, true));

    cleanups.push(() => revealObserver?.disconnect());

    // The band film opens on its 0:01 still; the first play starts it at 0.
    cleanups.push(startBandFilmAtZero(document));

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

<!-- Both blocks below are the server's markup while the first page hydrates,
     when the props do not carry it (markup.ts): Svelte leaves it as it
     is, and in development says so, which is ignored here. -->
<svelte:head>
  <!-- svelte-ignore hydration_html_changed -->
  <!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted freeze-emitted style block (build-time, no user input) -->
  {@html styleTag(styleCss + FROZEN_ENHANCE_CSS)}
</svelte:head>

<!-- svelte-ignore hydration_html_changed -->
<!-- eslint-disable-next-line svelte/no-at-html-tags -- trusted freeze template; tokens substituted for CMS content -->
{@html html}

{#if heroFilm}
  <Modal fullscreen bind:open={filmOpen} onclose={closeFilm} label="Video">
    {#if filmOpen}
      <!-- Live's film has no captions; docs/launch-handoff.md asks the client for them. -->
      <!-- svelte-ignore a11y_media_has_caption -->
      <video
        bind:this={filmEl}
        class="block h-full w-full"
        src={heroFilm}
        autoplay
        playsinline
        controls
        tabindex="0"
      ></video>
    {/if}
  </Modal>
{/if}
