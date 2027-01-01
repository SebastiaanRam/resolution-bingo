<script lang="ts">
  import '@fontsource-variable/nunito';
  import '../app.css';
  import { onMount } from 'svelte';
  import { goto, refreshAll } from '$app/navigation';
  import { page } from '$app/state';
  import { toast } from '#lib/client.svelte.ts';
  import Sheet from '#lib/components/Sheet.svelte';
  import SquareSheet from '#lib/components/SquareSheet.svelte';
  import TabBar from '#lib/components/TabBar.svelte';
  import WelcomePanel from '#lib/components/WelcomePanel.svelte';

  let { data, children } = $props();

  const view = $derived(data.view);
  const selected = $derived(
    view?.squares.find((s) => s.id === Number(page.url.searchParams.get('square')))
  );
  const onSetup = $derived(page.url.pathname === '/setup');

  // localStorage only exists in the browser, so the sheet waits until mounted.
  let mounted = $state(false);
  let dismissed = $state<string | null>(null);
  const welcomeKey = $derived(view ? `welcomed:${view.me.id}` : null);
  const showWelcome = $derived(
    mounted &&
      welcomeKey !== null &&
      dismissed !== welcomeKey &&
      localStorage.getItem(welcomeKey) === null
  );
  let invite = $state('');

  onMount(() => {
    mounted = true;
    // Other people change the board too, so refresh when the app comes back into view.
    const refresh = () => document.visibilityState === 'visible' && refreshAll();
    document.addEventListener('visibilitychange', refresh);
    return () => document.removeEventListener('visibilitychange', refresh);
  });

  function showToast(element: HTMLElement) {
    if (toast.message) element.showPopover();
    return () => element.matches(':popover-open') && element.hidePopover();
  }

  function closeWelcome() {
    if (welcomeKey) localStorage.setItem(welcomeKey, '1');
    dismissed = welcomeKey;
  }

  const closeSquare = () => goto(page.url.pathname, { reset: false, replace: true });

  // A Home Screen app on iOS has its own cookies, so allow pasting the link there.
  function openInvite(event: SubmitEvent) {
    event.preventDefault();
    const token = invite.trim().split('/join/').at(-1);
    if (token) location.assign(`/join/${encodeURIComponent(token)}`);
  }
</script>

<main>
  {#if view || onSetup}
    {@render children()}
  {:else}
    <h1>Resolution bingo</h1>
    <p>
      {page.url.searchParams.has('invite')
        ? 'That invite link no longer works. Ask the admin for a new one.'
        : 'Open your personal invite link to join.'}
    </p>
    <form class="stack" onsubmit={openInvite}>
      <label class="field">
        Or paste it here
        <input bind:value={invite} autocomplete="off" />
      </label>
      <button class="button">Open</button>
    </form>
  {/if}
</main>

{#if view && !onSetup}
  <TabBar />
  {#if selected}
    {#key selected.id}
      <SquareSheet {view} square={selected} onclose={closeSquare} />
    {/key}
  {:else if showWelcome}
    <Sheet label="Welcome" onclose={closeWelcome}>
      <WelcomePanel name={view.me.name} />
    </Sheet>
  {/if}
{/if}

<!-- A popover sits in the top layer, so errors stay visible above an open sheet. -->
<div class="toast" popover="manual" role="status" {@attach showToast}>{toast.message}</div>

<style>
  main {
    max-width: 430px;
    margin: 0 auto;
    padding: calc(1.25rem + env(safe-area-inset-top)) 1rem calc(6rem + env(safe-area-inset-bottom));
  }
  main > h1 {
    margin-bottom: 0.75rem;
  }
  main > p {
    margin-bottom: 1.5rem;
  }
  .toast {
    position: fixed;
    inset: calc(0.75rem + env(safe-area-inset-top)) 0 auto;
    margin: 0 auto;
    border: 0;
    width: max-content;
    max-width: calc(100% - 2rem);
    padding: 0.6rem 1rem;
    border-radius: 0.75rem;
    background: var(--text);
    color: var(--bg);
    font-size: 0.875rem;
  }
</style>
