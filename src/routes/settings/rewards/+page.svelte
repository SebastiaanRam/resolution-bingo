<script lang="ts">
  import { api, notify } from '#lib/client.svelte.ts';
  import PageHeader from '#lib/components/PageHeader.svelte';

  let { data } = $props();
  const board = $derived(data.view!.board);

  const fields = [
    ['rewardSquare', 'Square'],
    ['rewardRow', 'Row'],
    ['rewardLine', 'Column or Diagonal'],
    ['rewardFullCard', 'Full card']
  ] as const;
</script>

<PageHeader title="Reward texts" />

<form
  class="stack"
  onsubmit={async (e) => {
    e.preventDefault();
    const body = Object.fromEntries(new FormData(e.currentTarget));
    if (await api('/api/admin/rewards', body, 'PUT')) notify('Saved.');
  }}
>
  {#each fields as [name, label] (name)}
    <label class="field">
      {label}
      <input {name} value={board[name]} maxlength="120" required />
    </label>
  {/each}
  <button class="button">Save</button>
</form>
