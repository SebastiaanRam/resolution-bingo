<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let { title, aside }: { title: string; aside?: Snippet } = $props();
</script>

<header>
  <div class="kicker">
    <span>Resolution bingo</span>
    <a href="/settings" aria-label="Board settings"><Icon name="gear" size={18} /></a>
  </div>
  <div class="title">
    <h1>{title}</h1>
    {@render aside?.()}
  </div>
</header>

<style>
  header {
    margin-bottom: 1.25rem;
  }
  .kicker {
    display: flex;
    justify-content: space-between;
    align-items: center;
    color: var(--purple);
    font-size: 0.8rem;
  }
  .kicker a {
    color: var(--muted);
    display: flex;
    padding: 0.4rem;
    margin: -0.4rem;
  }
  .title {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 0.75rem;
    margin-top: 0.4rem;
  }
  h1 {
    font-size: 1.75rem;
    font-weight: 800;
    line-height: 1.2;
  }
</style>
