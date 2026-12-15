<script lang="ts">
  import FrozenPage from "$lib/frozen-page/FrozenPage.svelte";

  let { data } = $props();
</script>

<!-- The frozen home page: its own nav, footer and stylesheet are in the
     template, so the root layout renders it bare. -->
<!-- Keyed on its data, as the building route is: a preview refresh that
     changes only the slots replaces the markup, and FrozenPage's onMount
     bindings (the sticky nav, the menu) must bind to the new nodes (round 4). -->
{#key data}
  <FrozenPage template={data.template} styleCss={data.styleCss} slots={data.slots} />
{/key}
