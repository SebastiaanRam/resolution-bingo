<script lang="ts">
  import { api } from '#lib/client.svelte.ts';
  import InviteLink from '#lib/components/InviteLink.svelte';

  let { data } = $props();

  let secret = $state('');
  let names = $state(['', '', '', '', '']);
</script>

{#if data.invites}
  <div class="stack">
    <h1>Invite links</h1>
    <p>Send each person their own link. Anyone with a link can sign in as that player.</p>
    {#each data.invites as invite (invite.link)}
      <div>
        <p class="muted">{invite.name}</p>
        <InviteLink {...invite} />
      </div>
    {/each}
    <a class="button" href="/">Go to the board</a>
  </div>
{:else}
  <form
    class="stack"
    onsubmit={(e) => {
      e.preventDefault();
      api('/api/setup', { secret, names });
    }}
  >
    <h1>Set up the board</h1>
    <label class="field">
      Admin secret
      <input type="password" bind:value={secret} required />
    </label>
    {#each names.keys() as i (i)}
      <label class="field">
        {i === 0 ? 'Your name' : `Friend ${i}`}
        <input bind:value={names[i]} maxlength="20" placeholder="Player {i + 1}" />
      </label>
    {/each}
    <button class="button">Create board</button>
  </form>
{/if}
