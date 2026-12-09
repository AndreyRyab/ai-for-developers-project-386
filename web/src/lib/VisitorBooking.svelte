<script lang="ts">
  import { getAvailability } from '../sdk';

  const availability = getAvailability({ query: { meetingTypeId: 'short-session' } });
  const dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC',
  });
</script>

{#await availability}
  <p class="mt-4 text-stone-600" role="status">Loading available times…</p>
{:then result}
  {#if result.data}
    {@const time = new Intl.DateTimeFormat('en-GB', {
      timeZone: result.data.baseTimeZone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
    })}
    <label for="meeting-type" class="mt-6 block text-sm font-semibold">Meeting type</label>
    <select id="meeting-type" class="mt-2 rounded-lg border border-stone-300 bg-white px-3 py-2">
      <option value="short-session">Short session · 15 minutes</option>
    </select>
    <section aria-labelledby="available-times">
      <h2 id="available-times" class="mt-8 text-2xl font-semibold">Available times</h2>
      <p class="mt-1 text-stone-600">Time zone: <strong>{result.data.baseTimeZone}</strong></p>
      {#each result.data.days as day (day.date)}
        <h3 id={`day-${day.date}`} class="mt-5 font-semibold">
          <time datetime={day.date}>{dateLabel.format(new Date(day.date))}</time>
        </h3>
        <ul aria-labelledby={`day-${day.date}`} class="mt-2 flex flex-wrap gap-2">
          {#each day.slots as slot (slot.start)}
            <li class="rounded-md bg-teal-50 px-3 py-1 text-sm font-medium text-teal-900">
              <time datetime={slot.start}>{time.format(new Date(slot.start))}</time>
            </li>
          {/each}
        </ul>
      {/each}
    </section>
  {:else if result.response?.status === 409}
    <p class="mt-4 text-stone-600" role="status">{result.error?.message}</p>
  {:else}
    <p class="mt-4 text-red-700" role="alert">Could not load available times. Reload this page to try again.</p>
  {/if}
{:catch}
  <p class="mt-4 text-red-700" role="alert">Could not load available times. Reload this page to try again.</p>
{/await}
