<script lang="ts">
  import FrozenPage from "$lib/frozen-page/FrozenPage.svelte";

  let { data } = $props();
</script>

<!-- A frozen building page: its own nav, footer and stylesheet are in the
     template, so the root layout renders it bare. -->
<FrozenPage template={data.template} styleCss={data.styleCss} slots={data.slots} />
