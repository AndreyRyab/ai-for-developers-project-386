<script lang="ts">
  import { onMount } from 'svelte';
  import { listUpcomingMeetings, type UpcomingSchedule } from '../sdk';
  import ScheduleDays from './ScheduleDays.svelte';

  let { baseTimeZone }: { baseTimeZone: string } = $props();
  let days = $state<UpcomingSchedule>();
  let failed = $state(false);

  onMount(() => {
    let request: globalThis.AbortController | undefined;
    let timer: number;

    async function refresh() {
      globalThis.window.clearTimeout(timer);
      request?.abort();
      if (globalThis.document.hidden) return;

      // A minute boundary also covers midnight in the calendar's base time zone.
      timer = globalThis.window.setTimeout(refresh, 60_000 - Date.now() % 60_000);
      const controller = new globalThis.AbortController();
      request = controller;
      try {
        const { data } = await listUpcomingMeetings({ signal: controller.signal, throwOnError: true });
        if (controller.signal.aborted) return;
        days = data;
        failed = false;
      } catch {
        if (!controller.signal.aborted) failed = true;
      }
    }

    void refresh();
    globalThis.document.addEventListener('visibilitychange', refresh);
    globalThis.window.addEventListener('focus', refresh);
    return () => {
      request?.abort();
      globalThis.window.clearTimeout(timer);
      globalThis.document.removeEventListener('visibilitychange', refresh);
      globalThis.window.removeEventListener('focus', refresh);
    };
  });
</script>

<section class="mt-8" aria-labelledby="upcoming-meetings">
  <h2 id="upcoming-meetings" class="text-xl font-semibold">Upcoming meetings</h2>
  {#if days}
    <ScheduleDays {days} {baseTimeZone} />
  {:else if !failed}
    <p class="mt-3 text-stone-600" role="status">Loading upcoming meetings…</p>
  {/if}
  {#if failed}
    <p class="mt-3 text-red-700" role="alert">
      {days ? 'Upcoming meetings could not be refreshed.' : 'Upcoming meetings could not be loaded.'}
    </p>
  {/if}
</section>
