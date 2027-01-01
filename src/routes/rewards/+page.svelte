<script lang="ts">
  import { api } from '#lib/client.svelte.ts';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Toggle from '#lib/components/Toggle.svelte';

  let { data } = $props();
  const view = $derived(data.view!);

  const filled = $derived(view.squares.filter((s) => s.status === 'filled'));
  const mine = $derived(filled.filter((s) => s.mine));
  const others = $derived(filled.filter((s) => !s.mine));

  const rows = $derived(view.rewards.filter((r) => r.tier === 'row'));
  const lines = $derived(view.rewards.filter((r) => r.tier === 'column' || r.tier === 'diagonal'));
  const fullCard = $derived(view.rewards.find((r) => r.tier === 'full_card'));

  const nearLine = $derived(view.near.find((n) => n.kind !== 'row'));
  const nearRow = $derived(view.near.find((n) => n.kind === 'row'));

  const unlocked = $derived(filled.length > 0 || view.rewards.length > 0);
  const nameOf = (id: number) => view.players.find((p) => p.id === id)!.name;

  const claim = (id: number, claimed: boolean) => api(`/api/rewards/${id}`, { claimed });
</script>

<PageHeader title="Rewards" />

{#if unlocked}
  <h2 class="section-label">Unlocked</h2>
  <div class="stack">
    {#if fullCard}
      <article class="card shared">
        <p class="muted">Full card</p>
        <h3>{view.board.rewardFullCard}</h3>
        <Toggle
          label="Claimed"
          checked={fullCard.claimed}
          onchange={(v) => claim(fullCard.id, v)}
        />
      </article>
    {/if}
    {#each [...rows, ...lines] as reward (reward.id)}
      <article class="card shared">
        <p class="muted">{reward.tier === 'row' ? 'Row' : 'Column or Diagonal'}</p>
        <h3>{reward.label}</h3>
        <p>{reward.tier === 'row' ? view.board.rewardRow : view.board.rewardLine}</p>
        <Toggle label="Claimed" checked={reward.claimed} onchange={(v) => claim(reward.id, v)} />
      </article>
    {/each}

    {#if filled.length}
      <article class="card square">
        <p class="muted">Square</p>
        <p>{view.board.rewardSquare}</p>
        <p class="muted">
          {filled.length}
          {filled.length === 1 ? 'square' : 'squares'} complete
        </p>
        <ul>
          {#each mine as square (square.id)}
            <li>
              <Toggle
                label={square.title}
                checked={square.rewardClaimed}
                onchange={(claimed) => api(`/api/squares/${square.id}/claim`, { claimed })}
              />
            </li>
          {:else}
            <li class="muted">None of yours yet.</li>
          {/each}
        </ul>
        {#if others.length}
          <details>
            <summary>Others’ squares</summary>
            <ul>
              {#each others as square (square.id)}
                <li class="other">
                  {#if view.me.isAdmin}
                    <Toggle
                      label="{nameOf(square.workerId)}: {square.title}"
                      checked={square.rewardClaimed}
                      onchange={(claimed) => api(`/api/squares/${square.id}/claim`, { claimed })}
                    />
                  {:else}
                    <span>{nameOf(square.workerId)}: {square.title}</span>
                    <span class="muted">{square.rewardClaimed ? 'Claimed' : 'Not claimed'}</span>
                  {/if}
                </li>
              {/each}
            </ul>
          </details>
        {/if}
      </article>
    {/if}
  </div>
{/if}

<h2 class="section-label">Locked</h2>
<div class="stack locked">
  {#if !filled.length}
    <article class="card">
      <p>Square</p>
      <p>{view.board.rewardSquare}</p>
    </article>
  {/if}
  {#if !rows.length}
    <article class="card">
      <p>Row</p>
      <p>{view.board.rewardRow}</p>
      {#if nearRow}<p class="muted">{nearRow.message}</p>{/if}
    </article>
  {/if}
  {#if !lines.length}
    <article class="card">
      <p>Column or Diagonal</p>
      <p>{view.board.rewardLine}</p>
      {#if nearLine}<p class="muted">{nearLine.message}</p>{/if}
    </article>
  {/if}
  {#if !fullCard}
    <article class="card">
      <p>Full card</p>
      <p>{view.board.rewardFullCard}</p>
      <p class="muted">{filled.length}/{view.squares.length} squares complete</p>
    </article>
  {/if}
</div>

<style>
  h2.section-label {
    font-weight: 500;
  }
  .card {
    display: flex;
    flex-direction: column;
    gap: 0.4rem;
  }
  .shared {
    background: var(--lime);
    border-color: var(--lime);
  }
  .square {
    background: var(--lavender);
  }
  h3 {
    font-size: 1.15rem;
  }
  .locked .card {
    color: var(--muted);
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .other {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.3rem 0;
  }
  summary {
    cursor: pointer;
    color: var(--muted);
    font-size: 0.875rem;
    padding: 0.35rem 0;
  }
</style>
