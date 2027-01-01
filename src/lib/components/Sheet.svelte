<script lang="ts">
  import type { Snippet } from 'svelte';

  let { label, onclose, children }: { label: string; onclose: () => void; children: Snippet } =
    $props();

  function open(dialog: HTMLDialogElement) {
    dialog.showModal();
    return () => dialog.close();
  }
</script>

<!-- A click on the backdrop targets the dialog itself; Escape fires cancel. -->
<dialog
  {@attach open}
  aria-label={label}
  oncancel={(e) => {
    e.preventDefault();
    onclose();
  }}
  onclick={(e) => e.target === e.currentTarget && onclose()}
>
  <div class="body">
    <button type="button" class="close" onclick={onclose}>Close</button>
    {@render children()}
  </div>
</dialog>

<style>
  dialog {
    width: 100%;
    max-width: 430px;
    max-height: 90dvh;
    margin: auto auto 0;
    padding: 0;
    border: 0;
    border-radius: 1.25rem 1.25rem 0 0;
    background: var(--bg);
    color: var(--text);
  }
  dialog::backdrop {
    background: rgb(47 48 42 / 0.35);
  }
  .body {
    position: relative;
    padding: 1rem 1.25rem calc(1.5rem + env(safe-area-inset-bottom));
  }
  .close {
    position: absolute;
    top: 1rem;
    right: 1.25rem;
    border: 0;
    background: none;
    color: var(--muted);
    padding: 0.25rem 0 0.25rem 0.75rem;
  }
</style>
