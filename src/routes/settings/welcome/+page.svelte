<script lang="ts">
  import PageHeader from '#lib/components/PageHeader.svelte';
  import WelcomePanel from '#lib/components/WelcomePanel.svelte';

  let { data } = $props();
</script>

<PageHeader title="Welcome & setup" />
<WelcomePanel name={data.view!.me.name} />
