<script lang="ts">
  import { api, notify } from '#lib/client.svelte.ts';
  import PageHeader from '#lib/components/PageHeader.svelte';

  let { data } = $props();
  const view = $derived(data.view!);
</script>

<PageHeader title="Column themes" />

<div class="stack">
  {#each view.columns as column (column.id)}
    <form
      onsubmit={async (e) => {
        e.preventDefault();
        const themeName = new FormData(e.currentTarget).get('themeName');
        if (await api(`/api/admin/columns/${column.id}`, { themeName }, 'PUT')) notify('Saved.');
      }}
    >
      <label class="field">
        {column.letter}{column.isWildcard ? ' (wildcard)' : ''}
        <input name="themeName" value={column.themeName} maxlength="12" required />
      </label>
      <button class="button secondary">Save</button>
    </form>
  {/each}
</div>

<style>
  form {
    display: flex;
    align-items: flex-end;
    gap: 0.5rem;
  }
  label {
    flex: 1;
  }
  button {
    width: auto;
  }
</style>
