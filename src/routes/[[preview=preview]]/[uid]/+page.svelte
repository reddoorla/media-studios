<script lang="ts">
  import FrozenPage from "$lib/frozen-page/FrozenPage.svelte";

  let { data } = $props();
</script>

<!-- A frozen building page: its own nav, footer and stylesheet are in the
     template, so the root layout renders it bare. -->
<!-- Keyed: going from one building to the next by a band or the Buildings
     menu reuses this route, and FrozenPage's onMount bindings (the sticky nav,
     the menu, the reveal) must bind to the new page's markup (review round 2), and to a
     preview refresh's, which can change only the slots (round 3).
     Its slots, not all of `data`: only the page's own load makes those anew,
     and it brings the markup with them (markup.ts). -->
{#key data.slots}
  <FrozenPage
    template={data.template}
    styleCss={data.styleCss}
    slots={data.slots}
    drawn={data.drawn}
  />
{/key}
