<script lang="ts">
  import { onMount } from 'svelte';
  import { listUpcomingMeetings } from '../sdk';
  import ScheduleDays from './ScheduleDays.svelte';

  let { baseTimeZone }: { baseTimeZone: string } = $props();
  const loadSchedule = () => listUpcomingMeetings({ throwOnError: true });
  let schedule = $state(loadSchedule());
  onMount(() => {
    const localDate = new Intl.DateTimeFormat('sv-SE', { timeZone: baseTimeZone });
    let today = localDate.format(new Date());
    let timer: number;
    function updateDay() {
      const now = new Date();
      const date = localDate.format(now);
      if (date !== today) {
        today = date;
        schedule = loadSchedule();
      }
      globalThis.window.clearTimeout(timer);
      timer = globalThis.window.setTimeout(updateDay, 60_000 - now.getTime() % 60_000);
    }
    updateDay();
    globalThis.document.addEventListener('visibilitychange', updateDay);
    return () => {
      globalThis.window.clearTimeout(timer);
      globalThis.document.removeEventListener('visibilitychange', updateDay);
    };
  });
</script>

<section class="mt-8" aria-labelledby="upcoming-meetings">
  <h2 id="upcoming-meetings" class="text-xl font-semibold">Upcoming meetings</h2>
  {#await schedule}
    <p class="mt-3 text-stone-600" role="status">Loading upcoming meetings…</p>
  {:then { data }}
    <ScheduleDays days={data} {baseTimeZone} />
  {:catch}
    <p class="mt-3 text-red-700" role="alert">Upcoming meetings could not be loaded.</p>
  {/await}
</section>
