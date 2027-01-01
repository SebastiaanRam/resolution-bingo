<script lang="ts">
  import { page } from '$app/state';
  import Icon from './Icon.svelte';

  const tabs = [
    { href: '/', label: 'Board', icon: 'check' },
    { href: '/log', label: 'Log', icon: 'list' },
    { href: '/rewards', label: 'Rewards', icon: 'gift' }
  ] as const;
</script>

<nav>
  {#each tabs as tab (tab.href)}
    <a href={tab.href} aria-current={page.url.pathname === tab.href ? 'page' : undefined}>
      <Icon name={tab.icon} size={22} />
      {tab.label}
    </a>
  {/each}
</nav>

<style>
  nav {
    position: fixed;
    bottom: 0;
    left: 50%;
    transform: translateX(-50%);
    display: grid;
    grid-template-columns: repeat(3, 1fr);
    width: 100%;
    max-width: 430px;
    padding-bottom: env(safe-area-inset-bottom);
    border-top: 1px solid var(--border);
    background: var(--bg);
  }
  a {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.2rem;
    padding: 0.7rem 0 0.75rem;
    color: var(--muted);
    font-size: 0.75rem;
  }
  a[aria-current] {
    color: var(--purple);
  }
</style>
