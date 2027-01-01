<script lang="ts">
  import { api, notify } from '#lib/client.svelte.ts';
  import GoalForm from '#lib/components/GoalForm.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';

  let { data } = $props();
  const view = $derived(data.view!);

  async function save(id: number, goal: unknown) {
    if (await api(`/api/admin/squares/${id}`, goal, 'PUT')) notify('Saved.');
  }
</script>

<PageHeader title="Squares" />

{#each view.players as player (player.id)}
  <h2 class="section-label">{player.name}</h2>
  {#each view.squares.filter((s) => s.rowIndex === player.rowIndex) as square (square.id)}
    <details>
      <summary>
        <span class="muted">{view.columns[square.colIndex].themeName}</span>
        {square.title}
      </summary>
      <GoalForm initial={square} submitLabel="Save" onsubmit={(goal) => save(square.id, goal)} />
    </details>
  {/each}
{/each}

<style>
  details {
    border-bottom: 1px solid var(--border);
    padding: 0.75rem 0;
  }
  summary {
    cursor: pointer;
  }
  summary span {
    display: inline-block;
    min-width: 5rem;
  }
  details :global(form) {
    margin-top: 0.75rem;
  }
</style>
