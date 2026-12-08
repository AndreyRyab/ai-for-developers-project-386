<script lang="ts">
  import MeetingTypes from './MeetingTypes.svelte';
  import { initializeCalendar } from '../sdk';

  const calendar = initializeCalendar({
    body: { deviceTimeZone: Intl.DateTimeFormat().resolvedOptions().timeZone },
    throwOnError: true,
  });
</script>

{#await calendar then { data }}
  <p class="mt-4 text-stone-600">Working hours: Monday–Friday, 09:00–18:00 ({data.baseTimeZone}).</p>
{:catch}
  <p class="mt-4 text-red-700" role="alert">Could not load the calendar’s time zone. Reload this page to try again.</p>
{/await}
<MeetingTypes />
