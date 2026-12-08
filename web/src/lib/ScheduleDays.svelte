<script lang="ts">
  import type { UpcomingSchedule } from '../sdk';

  let { days, baseTimeZone }: { days: UpcomingSchedule; baseTimeZone: string } = $props();
  let now = $state(Date.now());
  const visibleDays = $derived(days.map(day => ({
    ...day, meetings: day.meetings.filter(meeting => Date.parse(meeting.start) > now),
  })));
  const heading = new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC',
  });

  const time = $derived(new Intl.DateTimeFormat('en-GB', {
    timeZone: baseTimeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }));

  function updateClock() {
    now = Date.now();
  }

  $effect(() => {
    const nextMeeting = visibleDays.find(day => day.meetings.length)?.meetings[0];
    if (nextMeeting) {
      const timer = globalThis.window.setTimeout(updateClock, Date.parse(nextMeeting.start) - Date.now());
      return () => globalThis.window.clearTimeout(timer);
    }
  });
</script>

<svelte:document onvisibilitychange={updateClock} />

{#if visibleDays.every(day => day.meetings.length === 0)}
  <p class="mt-3 text-stone-600">No upcoming meetings so far</p>
{/if}
<div class="mt-3 divide-y divide-stone-200 border-y border-stone-200">
  {#each visibleDays as day (day.date)}
    <div class="py-3">
      <h3 id={`day-${day.date}`} class="font-medium"><time datetime={day.date}>{heading.format(new Date(day.date))}</time></h3>
      {#if day.meetings.length}
        <ul aria-labelledby={`day-${day.date}`} class="mt-2 space-y-2">
          {#each day.meetings as meeting (meeting.start)}
            <li class="rounded-lg bg-teal-50 px-3 py-2">
              <p class="font-medium">{meeting.title}</p>
              <p class="text-sm text-stone-600"><time datetime={meeting.start}>{time.format(new Date(meeting.start))}</time>–<time datetime={meeting.end}>{time.format(new Date(meeting.end))}</time></p>
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {/each}
</div>
