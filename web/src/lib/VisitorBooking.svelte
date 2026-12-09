<script lang="ts">
  import { getAvailability, listMeetingTypes, type BookingConfirmation } from '../sdk';
  import VisitorDays from './VisitorDays.svelte';
  import BookingDialog from './BookingDialog.svelte';
  import BookingTime from './BookingTime.svelte';

  let dialog: BookingDialog;
  let unavailableReason = $state('');
  let confirmation = $state<BookingConfirmation>();
  const confirmedDate = $derived(confirmation && new Intl.DateTimeFormat('sv-SE', {
    timeZone: confirmation.baseTimeZone,
  }).format(new Date(confirmation.start)));
  let meetingTypeId = $state('short-session');
  const initialAvailability = getAvailability({ query: { meetingTypeId: 'short-session' } });
  let availability = $state(initialAvailability);
  const meetingTypes = initialAvailability.then(async ({ data }) =>
    data ? (await listMeetingTypes({ throwOnError: true })).data : [],
  );

  function refresh() {
    availability = getAvailability({ query: { meetingTypeId } });
  }
</script>

{#snippet receipt()}
  {#if confirmation}
    <div role="status" tabindex="-1" {@attach node => node.focus()} class="mt-2 rounded-lg bg-teal-50 p-3 text-sm text-teal-950">
      <strong>Booking confirmed</strong>
      <BookingTime interval={confirmation} baseTimeZone={confirmation.baseTimeZone} />
    </div>
  {/if}
{/snippet}

{#await meetingTypes}
  <p class="mt-4 text-stone-600" role="status">Loading available times…</p>
{:then types}
  {#if types.length}
    <label for="meeting-type" class="mt-6 block text-sm font-semibold">Meeting type</label>
    <select
      id="meeting-type"
      value={meetingTypeId}
      onchange={(event) => { meetingTypeId = event.currentTarget.value; confirmation = undefined; refresh(); }}
      class="mt-2 rounded-lg border border-stone-300 bg-white px-3 py-2"
    >
      {#each types as type (type.id)}
        <option value={type.id}>{type.title} · {type.durationMinutes} {type.durationMinutes === 1 ? 'minute' : 'minutes'}</option>
      {/each}
    </select>
  {/if}
  {#if unavailableReason}
    <p role="alert" tabindex="-1" {@attach node => node.focus()} class="mt-4 rounded-lg bg-amber-50 p-3 text-amber-950">
      {unavailableReason} Choose another time. Your title and description are saved in this form.
    </p>
  {/if}
  {#await availability}
    {@render receipt()}
    <p class="mt-4 text-stone-600" role="status">Loading available times…</p>
  {:then result}
    {#if confirmation && !result.data?.days.some(day => day.date === confirmedDate)}
      {@render receipt()}
    {/if}
    {#if result.data}
      {@const selectedType = types.find(type => type.id === meetingTypeId)}
      {@const baseTimeZone = result.data.baseTimeZone}
      <section aria-labelledby="available-times">
        <h2 id="available-times" class="mt-8 text-2xl font-semibold">Available times</h2>
        <p class="mt-1 text-stone-600">Time zone: <strong>{result.data.baseTimeZone}</strong></p>
        {#if !result.data.days.some(day => day.slots.length > 0)}
          <p class="mt-4 text-stone-600" role="status">No times available for this meeting type in the next 14 days.</p>
        {/if}
        {#if selectedType}
          <VisitorDays days={result.data.days} {baseTimeZone} {confirmedDate} {receipt}
            onSelect={slot => {
              dialog.open(selectedType, slot, baseTimeZone);
              unavailableReason = '';
            }} />
        {/if}
      </section>
    {:else if result.response?.status === 409}
      <p class="mt-4 text-stone-600" role="status">{result.error?.message}</p>
    {:else}
      <p class="mt-4 text-red-700" role="alert">Could not load available times. Reload this page to try again.</p>
    {/if}
  {/await}
{:catch}
  <p class="mt-4 text-red-700" role="alert">Could not load available times. Reload this page to try again.</p>
{/await}

<BookingDialog bind:this={dialog}
  onconfirmed={booking => { confirmation = booking; refresh(); }}
  onunavailable={reason => { unavailableReason = reason; confirmation = undefined; refresh(); }} />
