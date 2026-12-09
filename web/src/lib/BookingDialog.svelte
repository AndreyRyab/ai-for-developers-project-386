<script lang="ts">
  import { confirmBooking, type BookingConfirmation, type MeetingType, type TimeInterval } from '../sdk';
  import { validateMeetingDetails } from '../../../shared/meeting-type';
  import BookingTime from './BookingTime.svelte';

  let { onconfirmed, onunavailable }: {
    onconfirmed: (booking: BookingConfirmation) => void;
    onunavailable: (reason: string) => void;
  } = $props();
  let dialog: globalThis.HTMLDialogElement;
  let selection = $state<{ type: MeetingType; slot: TimeInterval; baseTimeZone: string }>();
  let title = $state('');
  let description = $state('');
  let errors = $state<{ title?: string; description?: string }>({});
  let message = $state('');
  let saving = $state(false);
  let choosingReplacement = false;

  export function open(type: MeetingType, slot: TimeInterval, baseTimeZone: string) {
    selection = { type, slot, baseTimeZone };
    if (!choosingReplacement) {
      title = '';
      description = '';
    }
    errors = {};
    message = '';
    dialog.showModal();
  }

  async function submit(event: globalThis.SubmitEvent) {
    event.preventDefault();
    if (saving || !selection) return;
    errors = validateMeetingDetails({ title, description });
    if (errors.title || errors.description) return;
    saving = true;
    message = '';
    try {
      const { data, error } = await confirmBooking({
        body: { meetingTypeId: selection.type.id, start: selection.slot.start, title, description },
      });
      if (data) {
        choosingReplacement = false;
        dialog.close();
        onconfirmed(data);
      } else if (error && 'code' in error && (error.code === 'overlapping-booking' || error.code === 'start-in-past')) {
        choosingReplacement = true;
        dialog.close();
        onunavailable(error.code === 'start-in-past' ? 'This start time has passed.' : 'Another visitor booked this time.');
      } else {
        message = error && 'message' in error ? error.message : 'Could not confirm this booking. Choose another time or try again.';
      }
    } catch {
      message = 'Could not confirm this booking. Try again.';
    } finally {
      saving = false;
    }
  }
</script>

<dialog bind:this={dialog} aria-labelledby="book-heading"
  oncancel={(event) => { if (saving) event.preventDefault(); }}
  class="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-stone-950 shadow-xl backdrop:bg-stone-950/40">
  <h2 id="book-heading" class="text-xl font-semibold">Book {selection?.type.title}</h2>
  {#if selection}
    <div class="mt-1 text-sm text-stone-600"><BookingTime interval={selection.slot} baseTimeZone={selection.baseTimeZone} /></div>
  {/if}
  <form onsubmit={submit} novalidate>
    <fieldset disabled={saving} class="mt-5 grid gap-4">
      <div>
        <label for="booking-title" class="mb-1 block text-sm font-medium">Title</label>
        <input id="booking-title" class="w-full rounded-lg border border-stone-400 p-2" required bind:value={title}
          aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'booking-title-error' : undefined} />
        {#if errors.title}<p id="booking-title-error" class="mt-1 text-sm text-red-700" role="alert">{errors.title}</p>{/if}
      </div>
      <div>
        <label for="booking-description" class="mb-1 block text-sm font-medium">Description</label>
        <textarea id="booking-description" class="w-full rounded-lg border border-stone-400 p-2" rows="3" required bind:value={description}
          aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? 'booking-description-error' : undefined}></textarea>
        {#if errors.description}<p id="booking-description-error" class="mt-1 text-sm text-red-700" role="alert">{errors.description}</p>{/if}
      </div>
      {#if message}<p class="text-sm text-red-700" role="alert">{message}</p>{/if}
      <div class="flex justify-end gap-3">
        <button type="button" class="rounded-lg border border-stone-300 px-4" onclick={() => dialog.close()}>Cancel</button>
        <button type="submit" class="min-h-11 rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white">{saving ? 'Confirming…' : 'Confirm booking'}</button>
      </div>
    </fieldset>
  </form>
</dialog>
