<script lang="ts">
  import Icon from '#lib/components/Icon.svelte';
  import PageHeader from '#lib/components/PageHeader.svelte';

  let { data } = $props();
  const view = $derived(data.view!);

  const welcome = {
    href: '/settings/welcome',
    title: 'Welcome & setup',
    detail: 'Home Screen and notifications'
  };
  const items = $derived(
    view.me.isAdmin
      ? [
          {
            href: '/settings/players',
            title: 'Players',
            detail: `${view.players.length} players and personal invite links`
          },
          {
            href: '/settings/columns',
            title: 'Column themes',
            detail: view.columns.map((c) => c.themeName).join(', ')
          },
          {
            href: '/settings/squares',
            title: 'Squares',
            detail: `${view.squares.length} squares, grouped by player`
          },
          { href: '/settings/rewards', title: 'Reward texts', detail: '4 reward tiers' },
          welcome
        ]
      : [welcome]
  );
</script>

<PageHeader title="Board settings" />

<ul>
  {#each items as item (item.href)}
    <li>
      <a href={item.href}>
        <span>
          <strong>{item.title}</strong>
          <small>{item.detail}</small>
        </span>
        <Icon name="chevron" size={18} />
      </a>
    </li>
  {/each}
</ul>

<style>
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  a {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 1rem 0;
    border-bottom: 1px solid var(--border);
    color: var(--muted);
  }
  strong {
    display: block;
    color: var(--text);
    font-size: 1.15rem;
  }
  small {
    font-size: 0.8rem;
  }
</style>
