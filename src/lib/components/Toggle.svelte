<script lang="ts">
  let {
    checked,
    label,
    onchange,
    disabled = false
  }: {
    checked: boolean;
    label: string;
    onchange: (checked: boolean) => unknown;
    disabled?: boolean;
  } = $props();
</script>

<button
  type="button"
  role="switch"
  aria-checked={checked}
  {disabled}
  onclick={() => onchange(!checked)}
>
  <span>{label}</span>
  <i></i>
</button>

<style>
  button {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 1rem;
    width: 100%;
    padding: 0.4rem 0;
    border: 0;
    background: none;
    text-align: left;
  }
  i {
    flex: none;
    width: 2.5rem;
    height: 1.4rem;
    padding: 2px;
    border-radius: 1rem;
    background: var(--track);
  }
  i::after {
    content: '';
    display: block;
    width: calc(1.4rem - 4px);
    height: calc(1.4rem - 4px);
    border-radius: 50%;
    background: #fff;
    transition: transform 0.15s;
  }
  [aria-checked='true'] i {
    background: var(--purple);
  }
  [aria-checked='true'] i::after {
    transform: translateX(1.1rem);
  }
</style>
