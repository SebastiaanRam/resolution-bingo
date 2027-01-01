<script lang="ts">
  import Icon from '#lib/components/Icon.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import ProgressBar from '#lib/components/ProgressBar.svelte';
  import type { SquareView } from '#lib/server/view.ts';

  let { data } = $props();
  const view = $derived(data.view!);
  const player = (id: number) => view.players.find((p) => p.id === id)!;

  const filled = $derived(view.squares.filter((s) => s.status === 'filled').length);
  const pending = $derived(view.squares.filter((s) => s.status === 'pending_approval'));
  const approvable = $derived(pending.filter((s) => s.can.approve));

  const rows = $derived(
    view.players.map((p) => {
      const squares = view.squares.filter((s) => s.rowIndex === p.rowIndex);
      return {
        player: p,
        squares,
        complete: squares.every((s) => s.status === 'filled')
      };
    })
  );

  function tone(s: SquareView) {
    if (s.status === 'filled') return 'filled';
    if (s.status === 'pending_approval') return 'pending';
    if (s.adopterId) return 'adopted';
    return s.isActive ? 'active' : 'open';
  }

  function description(s: SquareView) {
    const state =
      s.status === 'filled'
        ? 'filled'
        : s.status === 'pending_approval'
          ? 'needs approval'
          : s.isActive
            ? 'active'
            : 'open';
    const adopter = s.adopterId ? `, adopted by ${player(s.adopterId).name}` : '';
    return `${player(s.ownerId).name}: ${s.title}, ${state}${adopter}`;
  }
</script>

<PageHeader title={view.board.title}>
  {#snippet aside()}
    <span class="pill">{filled}/{view.squares.length}</span>
  {/snippet}
</PageHeader>

{#if pending.length}
  <a class="banner" href="?square={(approvable[0] ?? pending[0]).id}" data-sveltekit-reset="false">
    <Icon name="clock" />
    <span>Needs approval</span>
    <span>{pending.length}</span>
  </a>
{/if}

<div class="board" style:--size={view.board.gridSize}>
  <div class="line">
    <span></span>
    {#each view.columns as column (column.id)}
      <div class="head">
        <strong>{column.letter}</strong>
        <span>{column.themeName}</span>
      </div>
    {/each}
  </div>

  {#each rows as row (row.player.id)}
    <div class={['line', { complete: row.complete }]}>
      <div class="who">
        <span class="avatar" style:background={row.player.avatarColor}>{row.player.initial}</span>
        <span class="name">{row.player.name}</span>
        {#if row.player.id === view.me.id}
          <span class="note">you</span>
        {:else if row.player.droppedOut}
          <span class="note">out</span>
        {/if}
      </div>
      {#each row.squares as square (square.id)}
        <a
          class="tile {tone(square)}"
          href="?square={square.id}"
          aria-label={description(square)}
          data-sveltekit-reset="false"
        >
          <span class="mark">
            {#if square.status === 'filled'}
              <Icon name="check" size={14} />
            {:else if square.status === 'pending_approval'}
              <Icon name="clock" size={14} />
            {/if}
          </span>
          {#if square.adopterId}
            {const adopter = $derived(player(square.adopterId))}
            <span class="badge" style:background={adopter.avatarColor}>{adopter.initial}</span>
          {/if}
          <span class="title">{square.title}</span>
          {#if square.status === 'open' && square.type === 'habit' && square.rolling > 0}
            <div class={['bar', { quiet: !square.isActive }]}>
              <ProgressBar
                value={square.rolling}
                max={view.requiredWeeks}
                label="Weeks completed"
              />
            </div>
          {/if}
        </a>
      {/each}
    </div>
  {/each}
</div>

{#if view.near.length}
  <p class="near">
    {view.near[0].message}{view.near.length > 1 ? ` · ${view.near.length - 1} more` : ''}
  </p>
{/if}

<style>
  .pill {
    padding: 0.35rem 0.8rem;
    border-radius: 0.6rem;
    background: var(--lime);
    font-weight: 800;
    font-size: 0.8rem;
  }
  .banner {
    display: grid;
    grid-template-columns: auto 1fr auto;
    align-items: center;
    gap: 0.75rem;
    padding: 0.7rem 0.9rem;
    border-radius: 0.75rem;
    background: var(--peach);
    font-weight: 700;
    font-size: 0.875rem;
    margin-bottom: 1rem;
  }
  .board {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
    margin: 0 -0.25rem;
  }
  .line {
    display: grid;
    grid-template-columns: 2.6rem repeat(var(--size), minmax(0, 1fr));
    gap: 0.35rem;
    border-radius: 0.6rem;
  }
  .line.complete {
    box-shadow: 0 0 0 3px var(--lime);
  }
  .head {
    display: flex;
    flex-direction: column;
    align-items: center;
    padding-bottom: 0.15rem;
  }
  .head strong {
    color: var(--purple);
    font-size: 1.15rem;
    font-weight: 800;
  }
  .head span {
    color: var(--muted);
    font-size: 0.6rem;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .who {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 0.15rem;
    min-width: 0;
    padding-right: 0.15rem;
  }
  .avatar {
    display: grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 50%;
    font-size: 0.8rem;
  }
  .name {
    max-width: 100%;
    overflow-wrap: anywhere;
    text-align: center;
    line-height: 1.15;
    font-size: 0.65rem;
    font-weight: 700;
  }
  .note {
    color: var(--muted);
    font-size: 0.6rem;
  }
  .tile {
    position: relative;
    display: flex;
    flex-direction: column;
    min-height: 5.75rem;
    min-width: 0;
    padding: 0.35rem 0.15rem 0.45rem 0.25rem;
    border: 1px solid var(--border);
    border-radius: 0.55rem;
  }
  .filled {
    background: var(--lime);
    border-color: var(--lime-border);
  }
  .pending {
    background: var(--peach);
    border-color: var(--peach-border);
  }
  .adopted {
    background: var(--blue);
    border-color: var(--blue-border);
  }
  .active {
    background: var(--lavender);
    border-color: var(--lavender-border);
  }
  .mark {
    display: flex;
    height: 1.1rem;
  }
  .badge {
    position: absolute;
    top: 0.25rem;
    right: 0.25rem;
    display: grid;
    place-items: center;
    width: 0.95rem;
    height: 0.95rem;
    border-radius: 50%;
    font-size: 0.55rem;
    font-weight: 700;
  }
  .title {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
    line-clamp: 4;
    overflow: hidden;
    overflow-wrap: break-word;
    hyphens: auto;
    font-size: 0.65rem;
    letter-spacing: -0.01em;
    font-weight: 700;
    line-height: 1.3;
  }
  .bar {
    padding: 0.35rem 0.1rem 0 0;
  }
  .bar.quiet {
    filter: grayscale(1) opacity(0.35);
  }
  .near {
    margin-top: 1rem;
    text-align: center;
    color: var(--muted);
    font-size: 0.8rem;
  }
</style>
