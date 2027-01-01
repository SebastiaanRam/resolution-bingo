<script lang="ts">
  import { api } from '#lib/client.svelte.ts';
  import Icon from '#lib/components/Icon.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import ProgressBar from '#lib/components/ProgressBar.svelte';
  import type { SquareView } from '#lib/server/view.ts';

  let { data } = $props();
  const view = $derived(data.view!);

  const mine = $derived(view.squares.filter((s) => s.mine));
  const active = $derived(mine.filter((s) => s.isActive));
  const others = $derived(mine.filter((s) => !s.isActive));

  let busy = $state(false);

  async function act(square: SquareView, action: string) {
    busy = true;
    await api(`/api/squares/${square.id}/${action}`);
    busy = false;
  }

  function summary(s: SquareView) {
    if (s.status === 'filled') return 'Done';
    if (s.status === 'pending_approval') return 'Waiting for approval';
    if (s.type === 'habit' && s.rolling > 0) return `${s.rolling} of ${view.requiredWeeks} weeks`;
    return 'Open';
  }

  function adoptedFrom(s: SquareView) {
    if (!s.adopterId) return '';
    return `Adopted from ${view.players.find((p) => p.id === s.ownerId)!.name}`;
  }
</script>

<PageHeader title="Log" />
<p class="muted intro">Your active squares</p>

<div class="stack cards">
  {#each active as square (square.id)}
    <article>
      <h2>
        <a href="?square={square.id}" data-sveltekit-reset="false">
          {square.title}
        </a>
      </h2>
      {#if square.adopterId}<p class="muted">{adoptedFrom(square)}</p>{/if}

      {#if square.type === 'habit'}
        <p class="muted">{square.thisWeek} of {square.weeklyTarget} this week</p>
        <ProgressBar value={square.thisWeek} max={square.weeklyTarget} label="This week" />
        <p class="muted">{square.rolling} of {view.requiredWeeks} weeks</p>
        <ProgressBar value={square.rolling} max={view.requiredWeeks} label="Weeks completed" />
      {/if}

      {#if square.status === 'pending_approval'}
        <p class="muted">Waiting for approval</p>
      {:else if square.can.log}
        <button class="button" disabled={busy} onclick={() => act(square, 'log')}>Log</button>
      {:else if square.can.markDone}
        <button class="button" disabled={busy} onclick={() => act(square, 'done')}>
          Mark done
        </button>
      {/if}

      {#if square.can.undo}
        <button class="link" disabled={busy} onclick={() => act(square, 'undo')}>
          Undo today’s log
        </button>
      {/if}
    </article>
  {:else}
    <p class="muted">No active squares. Open one below to make it active.</p>
  {/each}
</div>

<h2 class="others">Your other squares</h2>
<ul>
  {#each others as square (square.id)}
    <li>
      <a href="?square={square.id}" data-sveltekit-reset="false">
        <span>
          {square.title}
          <small>
            {summary(square)}{square.adopterId ? ` · ${adoptedFrom(square)}` : ''}
          </small>
        </span>
        <Icon name="chevron" size={16} />
      </a>
    </li>
  {/each}
</ul>

<style>
  .intro {
    margin: -0.5rem 0 0.9rem;
  }
  .cards {
    gap: 1rem;
  }
  article {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    padding: 1.25rem;
    border-radius: 1rem;
    background: var(--lavender);
  }
  article h2 {
    font-size: 1.2rem;
  }
  article p {
    margin-top: 0.35rem;
  }
  article .button {
    margin-top: 0.75rem;
  }
  .link {
    border: 0;
    background: none;
    color: var(--purple);
    padding: 0.35rem;
    font-size: 0.875rem;
  }
  .others {
    font-size: 1.15rem;
    margin: 1.5rem 0 0.25rem;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  li a {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 0.9rem 0;
    border-bottom: 1px solid var(--border);
    color: var(--text);
  }
  li small {
    display: block;
    color: var(--muted);
    font-size: 0.8rem;
  }
</style>
