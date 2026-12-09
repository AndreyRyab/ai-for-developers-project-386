<script lang="ts">
  import type { AvailabilityDay, TimeInterval } from '../sdk';

  let { days, baseTimeZone, onSelect }: {
    days: AvailabilityDay[];
    baseTimeZone: string;
    onSelect?: (slot: TimeInterval) => void;
  } = $props();

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
  const time = $derived(new Intl.DateTimeFormat('en-GB', {
    timeZone: baseTimeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }));
</script>

{#each days as day (day.date)}
  <h3 id={`day-${day.date}`} class="mt-5 font-semibold">
    <time datetime={day.date}>{dateLabel.format(new Date(day.date))}</time>
  </h3>
  <ul aria-labelledby={`day-${day.date}`} class="mt-2 flex flex-wrap gap-2">
    {#each day.slots as slot (slot.start)}
      <li class="rounded-md bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900">
        {#if onSelect}
          <button type="button" onclick={() => onSelect?.(slot)}>
            <time datetime={slot.start}>{time.format(new Date(slot.start))}</time>
          </button>
        {:else}
          <time datetime={slot.start}>{time.format(new Date(slot.start))}</time>
        {/if}
      </li>
    {/each}
  </ul>
{/each}
