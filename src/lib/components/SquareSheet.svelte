<script lang="ts">
  import { api } from '#lib/client.svelte.ts';
  import type { BoardView, SquareView } from '#lib/server/view.ts';
  import GoalForm from './GoalForm.svelte';
  import ProgressBar from './ProgressBar.svelte';
  import Sheet from './Sheet.svelte';
  import Toggle from './Toggle.svelte';

  let { view, square, onclose }: { view: BoardView; square: SquareView; onclose: () => void } =
    $props();

  let form = $state<'swap' | 'adopt' | null>(null);
  let busy = $state(false);

  const column = $derived(view.columns[square.colIndex]);
  const nameOf = (id: number) => view.players.find((p) => p.id === id)?.name ?? '';
  const statusText = $derived(
    square.status === 'filled'
      ? `Filled, approved by ${square.approvedBy}`
      : square.status === 'pending_approval'
        ? 'Waiting for approval'
        : 'Open'
  );

  async function act(action: string, body: unknown = {}) {
    busy = true;
    const ok = await api(`/api/squares/${square.id}/${action}`, body);
    busy = false;
    return ok;
  }

  async function submitGoal(goal: unknown) {
    if (form && (await act(form, goal))) form = null;
  }
</script>

<Sheet label={square.title} {onclose}>
  <p class="muted">{column.letter} · {column.themeName} · {nameOf(square.ownerId)}</p>
  <h2>{square.title}</h2>
  <p class="muted">
    {statusText}{square.adopterId ? ` · adopted by ${nameOf(square.adopterId)}` : ''}
  </p>

  {#if square.type === 'habit'}
    <div class="metrics">
      <p>{square.thisWeek} of {square.weeklyTarget} this week</p>
      <ProgressBar value={square.thisWeek} max={square.weeklyTarget} label="This week" />
      <p>{square.rolling} of {view.requiredWeeks} weeks</p>
      <ProgressBar value={square.rolling} max={view.requiredWeeks} label="Weeks completed" />
    </div>
    <ol class="weeks" aria-label="Last 12 weeks">
      {#each square.weeks as week (week.isoWeek)}
        <li
          class={{ qualified: week.qualified, current: week.current }}
          aria-label="{week.isoWeek}: {week.count} logged"
        >
          <b>{week.count}</b>
          <span>{week.isoWeek.slice(5)}</span>
        </li>
      {/each}
    </ol>
  {/if}

  <div class="stack actions">
    {#if square.can.log}
      <button class="button" disabled={busy} onclick={() => act('log')}>Log</button>
    {/if}
    {#if square.can.markDone}
      <button class="button" disabled={busy} onclick={() => act('done')}>Mark done</button>
    {/if}
    {#if square.can.approve}
      <button class="button" disabled={busy} onclick={() => act('approve')}>Approve</button>
    {/if}
    {#if square.can.undo}
      <button class="button secondary" disabled={busy} onclick={() => act('undo')}>
        Undo today’s log
      </button>
    {/if}
    {#if square.can.reopen}
      <button class="button secondary" disabled={busy} onclick={() => act('reopen')}>
        Return to open
      </button>
    {/if}
    {#if square.can.manage}
      <Toggle
        label="Active (sends reminders)"
        checked={square.isActive}
        disabled={busy || (!square.isActive && !square.can.activate)}
        onchange={(active) => act('active', { active })}
      />
      {#if !square.isActive && !square.can.activate}
        <p class="muted">Two squares are already active.</p>
      {/if}
    {/if}

    {#if square.can.swap && form !== 'swap'}
      <button class="button secondary" onclick={() => (form = 'swap')}>
        Swap ({view.me.swapsLeft} left)
      </button>
    {/if}
    {#if square.can.adopt && form !== 'adopt'}
      <button class="button" onclick={() => (form = 'adopt')}>Adopt</button>
    {/if}
    {#if (form === 'swap' && square.can.swap) || (form === 'adopt' && square.can.adopt)}
      <p class="muted">
        {column.isWildcard
          ? 'Wildcard column: any goal works.'
          : `Your new goal has to fit the ${column.themeName} theme.`}
        {form === 'swap' ? 'Swapping clears the logs on this square.' : ''}
      </p>
      <GoalForm
        initial={{ title: '', type: square.type, weeklyTarget: square.weeklyTarget }}
        submitLabel={form === 'swap' ? 'Swap goal' : 'Adopt square'}
        onsubmit={submitGoal}
      />
    {/if}
  </div>
</Sheet>

<style>
  h2 {
    font-size: 1.4rem;
    margin: 0.5rem 0 0.15rem;
  }
  .metrics {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    margin-top: 1rem;
    font-size: 0.875rem;
  }
  .metrics p {
    margin-top: 0.4rem;
  }
  .weeks {
    display: grid;
    grid-template-columns: repeat(6, 1fr);
    gap: 0.35rem;
    padding: 0;
    margin: 1rem 0 0;
    list-style: none;
  }
  .weeks li {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding: 0.3rem 0;
    border: 1px solid var(--border);
    border-radius: 0.5rem;
    font-size: 0.8rem;
  }
  .weeks span {
    color: var(--muted);
    font-size: 0.65rem;
  }
  .weeks .qualified {
    background: var(--lime);
    border-color: var(--lime-border);
  }
  .weeks .current {
    border-color: var(--purple);
  }
  .actions {
    margin-top: 1.25rem;
  }
</style>
