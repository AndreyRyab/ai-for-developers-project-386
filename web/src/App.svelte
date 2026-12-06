<script lang="ts">
  import { onMount } from 'svelte';
  import { Badge } from '$lib/components/ui/badge';
  import { getHealth } from './sdk';

  let status = $state('Connecting to API…');

  onMount(async () => {
    try {
      const { data } = await getHealth({ throwOnError: true });
      status = data.status === 'ok' ? 'API connected' : 'API unavailable';
    } catch {
      status = 'API unavailable';
    }
  });
</script>

<main class="mx-auto max-w-3xl space-y-3 px-6 py-12">
  <h1 class="text-3xl font-semibold tracking-tight">Call Calendar</h1>
  <Badge variant="secondary" role="status">{status}</Badge>
</main>
