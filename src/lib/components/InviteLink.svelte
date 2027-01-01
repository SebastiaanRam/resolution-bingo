<script lang="ts">
  import { notify } from '#lib/client.svelte.ts';

  let { name, link }: { name: string; link: string } = $props();

  async function copy() {
    try {
      await navigator.clipboard.writeText(link);
      notify(`Copied ${name}’s link.`);
    } catch {
      notify('Could not copy. Select the link instead.');
    }
  }
</script>

<div>
  <input readonly value={link} aria-label="{name}’s invite link" />
  <button type="button" class="button secondary" onclick={copy}>Copy</button>
</div>

<style>
  div {
    display: flex;
    gap: 0.5rem;
  }
  input {
    flex: 1;
    min-width: 0;
    padding: 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.6rem;
    background: #fff;
    font-size: 0.75rem;
  }
  button {
    width: auto;
    padding: 0.5rem 0.75rem;
  }
</style>
