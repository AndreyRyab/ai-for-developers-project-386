<script lang="ts">
  import type { AvailabilityDay, BookingConfirmation, TimeInterval } from '../sdk';
  import BookingTime from './BookingTime.svelte';

  let { days, baseTimeZone, onSelect, confirmation }: {
    days: AvailabilityDay[];
    baseTimeZone: string;
    onSelect: (slot: TimeInterval) => void;
    confirmation?: BookingConfirmation;
  } = $props();

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
  const time = $derived(new Intl.DateTimeFormat('en-GB', {
    timeZone: baseTimeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }));
  const confirmedDate = $derived(confirmation && new Intl.DateTimeFormat('sv-SE', {
    timeZone: confirmation.baseTimeZone,
  }).format(new Date(confirmation.start)));
</script>

{#each days as day (day.date)}
  {@const intervals = [
    ...day.slots.map(slot => ({ ...slot, occupied: false })),
    ...day.occupied.map(booking => ({ ...booking, occupied: true })),
  ].sort((a, b) => Date.parse(a.start) - Date.parse(b.start))}
  <h3 id={`day-${day.date}`} class="mt-5 font-semibold">
    <time datetime={day.date}>{dateLabel.format(new Date(day.date))}</time>
  </h3>
  {#if confirmation && confirmedDate === day.date}
    <div role="status" tabindex="-1" {@attach node => node.focus()} class="mt-2 rounded-lg bg-teal-50 p-3 text-sm text-teal-950">
      <strong>Booking confirmed</strong>
      <BookingTime interval={confirmation} baseTimeZone={confirmation.baseTimeZone} />
    </div>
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
