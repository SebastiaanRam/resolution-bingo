<script lang="ts">
  import { onMount } from 'svelte';
  import {
    currentSubscription,
    disablePush,
    enablePush,
    pushSupported
  } from '#lib/client.svelte.ts';
  import Toggle from './Toggle.svelte';

  let { name }: { name: string } = $props();

  let supported = $state(false);
  let enabled = $state(false);
  let busy = $state(false);

  onMount(async () => {
    supported = pushSupported();
    enabled = (await currentSubscription()) !== null;
  });

  async function set(on: boolean) {
    busy = true;
    try {
      if (on) enabled = await enablePush();
      else {
        await disablePush();
        enabled = false;
      }
    } finally {
      busy = false;
    }
  }
</script>

<div class="stack">
  <h2>Hi {name}</h2>
  <p>This is your shared 2027 bingo board.</p>
  <h3>Add it to your Home Screen (iPhone)</h3>
  <ol>
    <li>Open this page in Safari.</li>
    <li>Tap the Share button.</li>
    <li>Choose “Add to Home Screen”.</li>
    <li>Open Bingo from your Home Screen.</li>
  </ol>
  <h3>Notifications</h3>
  {#if supported}
    <Toggle label="Enable notifications" checked={enabled} disabled={busy} onchange={set} />
  {:else}
    <p class="muted">On iPhone, notifications work after you add the app to your Home Screen.</p>
  {/if}
</div>

<style>
  h2 {
    font-size: 1.4rem;
  }
  h3 {
    font-size: 1rem;
    margin-top: 0.5rem;
  }
  ol {
    margin: 0;
    padding-left: 1.25rem;
    line-height: 1.6;
  }
</style>
