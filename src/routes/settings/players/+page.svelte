<script lang="ts">
  import { api } from '#lib/client.svelte.ts';
  import InviteLink from '#lib/components/InviteLink.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Toggle from '#lib/components/Toggle.svelte';

  let { data } = $props();
  const view = $derived(data.view!);

  function regenerate(id: number, name: string) {
    if (confirm(`Make a new link for ${name}? The old link and their sign-in stop working.`)) {
      api(`/api/admin/players/${id}/invite`);
    }
  }
</script>

<PageHeader title="Players" />

<div class="stack">
  {#each view.players as player (player.id)}
    <article class="card stack">
      <form
        onsubmit={(e) => {
          e.preventDefault();
          const name = new FormData(e.currentTarget).get('name');
          api(`/api/admin/players/${player.id}`, { name }, 'PATCH');
        }}
      >
        <label class="field">
          Name
          <input name="name" value={player.name} maxlength="20" required />
        </label>
        <button class="button secondary">Save</button>
      </form>
      <InviteLink name={player.name} link={data.links[player.id]} />
      <button class="link" onclick={() => regenerate(player.id, player.name)}>
        Make a new link
      </button>
      <Toggle
        label="Dropped out"
        checked={player.droppedOut}
        onchange={(droppedOut) => api(`/api/admin/players/${player.id}`, { droppedOut }, 'PATCH')}
      />
    </article>
  {/each}
</div>

<style>
  form {
    display: flex;
    align-items: flex-end;
    gap: 0.5rem;
  }
  form label {
    flex: 1;
  }
  form button {
    width: auto;
  }
  .link {
    align-self: flex-start;
    border: 0;
    padding: 0;
    background: none;
    color: var(--purple);
    font-size: 0.875rem;
  }
</style>
