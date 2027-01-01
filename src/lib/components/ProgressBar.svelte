<script lang="ts">
  let { value, max, label }: { value: number; max: number; label: string } = $props();
</script>

<div
  class="track"
  role="progressbar"
  aria-label={label}
  aria-valuenow={Math.min(value, max)}
  aria-valuemin="0"
  aria-valuemax={max}
>
  <div style:width="{Math.min(1, value / max) * 100}%"></div>
</div>

<style>
  .track {
    height: 4px;
    border-radius: 2px;
    background: var(--track);
    overflow: hidden;
  }
  .track div {
    height: 100%;
    border-radius: 2px;
    background: var(--purple);
  }
</style>
