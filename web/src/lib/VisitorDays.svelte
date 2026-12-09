<script lang="ts">
  import { dateFormatter, timeFormatter } from './date-time';
  import type { Snippet } from 'svelte';
  import type { AvailabilityDay, TimeInterval } from '../sdk';

  let { days, baseTimeZone, onSelect, confirmedDate, receipt }: {
    days: AvailabilityDay[];
    baseTimeZone: string;
    onSelect: (slot: TimeInterval) => void;
    confirmedDate?: string;
    receipt: Snippet;
  } = $props();

  const dateLabel = dateFormatter('UTC');
  const time = $derived(timeFormatter(baseTimeZone));
</script>

{#each days as day (day.date)}
  {@const intervals = [
    ...day.slots.map(slot => ({ ...slot, occupied: false })),
    ...day.occupied.map(booking => ({ ...booking, occupied: true })),
  ].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))}
  <h3 id={`day-${day.date}`} class="mt-5 font-semibold">
    <time datetime={day.date}>{dateLabel.format(new Date(day.date))}</time>
  </h3>
  {#if confirmedDate === day.date}
    {@render receipt()}
  {/if}
  <ul aria-labelledby={`day-${day.date}`} class="mt-2 flex flex-wrap gap-2">
    {#each intervals as interval (interval.start)}
      <li>
        {#if interval.occupied}
          <span class="inline-block rounded-md bg-stone-100 px-3 py-2 text-sm text-stone-700">Occupied · <time datetime={interval.start}>{time.format(new Date(interval.start))}</time>–<time datetime={interval.end}>{time.format(new Date(interval.end))}</time></span>
        {:else}
          <button type="button" class="rounded-md bg-teal-50 px-3 py-2 text-sm font-medium text-teal-900 hover:bg-teal-100" onclick={() => onSelect(interval)}>
            <time datetime={interval.start}>{time.format(new Date(interval.start))}</time>
          </button>
        {/if}
      </li>
    {/each}
  </ul>
{/each}
