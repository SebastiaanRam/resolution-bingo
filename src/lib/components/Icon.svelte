<script lang="ts">
  const paths = {
    check: 'M4 12.5l5 5L20 6.5',
    list: 'M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01',
    gift: 'M4 11h16v9H4zM3 7h18v4H3zM12 7v13M12 7c-5 0-5-4-2.5-4S12 7 12 7zm0 0c5 0 5-4 2.5-4S12 7 12 7z',
    clock: 'M12 3a9 9 0 100 18 9 9 0 000-18zM12 7v5l3 2',
    chevron: 'M9 5l7 7-7 7',
    gear: 'M12 9a3 3 0 100 6 3 3 0 000-6zM19.4 13.5l1.6 1.2-2 3.5-1.9-.8a7 7 0 01-2.6 1.5L14.200 21h-4l-.3-2.100a7 7 0 01-2.600-1.500l-1.9.8-2-3.5L5 13.500a7 7 0 010-3L3.4 9.300l2-3.500 1.9.8a7 7 0 012.600-1.500L10.200 3h4l.3 2.100a7 7 0 012.6 1.500l1.9-.8 2 3.500-1.600 1.200a7 7 0 010 3z'
  };

  let { name, size = 20 }: { name: keyof typeof paths; size?: number } = $props();
</script>

<svg
  width={size}
  height={size}
  viewBox="0 0 24 24"
  fill="none"
  stroke="currentColor"
  stroke-width="1.8"
  stroke-linecap="round"
  stroke-linejoin="round"
  aria-hidden="true"
>
  <path d={paths[name]} />
</svg>
