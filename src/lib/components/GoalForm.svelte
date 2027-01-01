<script lang="ts">
  import type { SquareType } from '#lib/domain/types.ts';

  let {
    initial,
    submitLabel,
    onsubmit
  }: {
    initial: { title: string; type: SquareType; weeklyTarget: number };
    submitLabel: string;
    onsubmit: (goal: { title: string; type: SquareType; weeklyTarget: number }) => unknown;
  } = $props();

  // The form edits a copy, so a data refresh does not overwrite what is being typed.
  const start = () => ({ ...initial });
  let goal = $state(start());
  let busy = $state(false);
</script>

<form
  class="stack"
  onsubmit={async (e) => {
    e.preventDefault();
    busy = true;
    await onsubmit($state.snapshot(goal));
    busy = false;
  }}
>
  <label class="field">
    Goal
    <input bind:value={goal.title} maxlength="60" required />
  </label>
  <label class="field">
    Type
    <select bind:value={goal.type}>
      <option value="habit">Habit</option>
      <option value="one_off">One-off</option>
    </select>
  </label>
  {#if goal.type === 'habit'}
    <label class="field">
      Times per week
      <input type="number" min="1" max="14" bind:value={goal.weeklyTarget} required />
    </label>
  {/if}
  <button class="button" disabled={busy}>{submitLabel}</button>
</form>
