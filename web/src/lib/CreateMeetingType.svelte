<script lang="ts">
  import { createMeetingType, type MeetingType, type MeetingTypeValidationErrors } from '../sdk';
  import { validateMeetingType } from '../../../shared/meeting-type';
  import { parseDuration } from './duration';

  let { oncreate }: { oncreate: (saved: MeetingType) => void } = $props();
  const primaryButton = 'min-h-11 rounded-lg bg-teal-800 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-900';
  const fieldLabel = 'mb-1 block text-sm font-medium';
  const fieldInput = 'w-full rounded-lg border border-stone-400 p-2';
  const fieldError = 'mt-1 text-sm text-red-700';

  let dialog: globalThis.HTMLDialogElement;
  let form: globalThis.HTMLFormElement;
  let saving = $state(false);
  let message = $state('');
  let errors = $state<MeetingTypeValidationErrors>({});

  function open() {
    form.reset();
    errors = {};
    message = '';
    dialog.showModal();
  }

  async function submit(event: globalThis.SubmitEvent) {
    event.preventDefault();
    if (saving) return;
    const entries = new globalThis.FormData(form);
    const body = {
      title: String(entries.get('title')),
      description: String(entries.get('description')),
      durationMinutes: parseDuration(String(entries.get('durationMinutes'))),
    };
    message = '';
    errors = validateMeetingType(body);
    if (Object.keys(errors).length) return;

    saving = true;
    try {
      const { data, error, response } = await createMeetingType({ body });
      if (data) {
        oncreate(data);
        dialog.close();
      } else if (response?.status === 400 && error) {
        errors = error;
      } else {
        message = 'Could not save the meeting type. Try again.';
      }
    } finally {
      saving = false;
    }
  }
</script>

<button type="button" class={[primaryButton, 'mt-4']} onclick={open}>Create a new meeting type</button>

<dialog
  bind:this={dialog}
  class="m-auto w-[calc(100%-2rem)] max-w-md rounded-2xl bg-white p-6 text-stone-950 shadow-xl backdrop:bg-stone-950/40"
  aria-labelledby="create-type-heading"
  oncancel={(event) => { if (saving) event.preventDefault(); }}
>
  <h2 id="create-type-heading" class="text-xl font-semibold">Create a new meeting type</h2>
  <form bind:this={form} novalidate onsubmit={submit}>
    <fieldset disabled={saving} class="mt-5 grid gap-4">
      <div>
        <label class={fieldLabel} for="type-title">Title</label>
        <input class={fieldInput} id="type-title" name="title" required
          aria-invalid={Boolean(errors.title)} aria-describedby={errors.title ? 'title-error' : undefined} />
        {#if errors.title}<p id="title-error" class={fieldError} role="alert">{errors.title}</p>{/if}
      </div>
      <div>
        <label class={fieldLabel} for="type-description">Description</label>
        <textarea class={fieldInput} id="type-description" name="description" rows="3" required
          aria-invalid={Boolean(errors.description)} aria-describedby={errors.description ? 'description-error' : undefined}></textarea>
        {#if errors.description}<p id="description-error" class={fieldError} role="alert">{errors.description}</p>{/if}
      </div>
      <div>
        <label class={fieldLabel} for="type-duration">Duration in minutes</label>
        <input class={fieldInput} id="type-duration" name="durationMinutes" type="text" inputmode="decimal" required
          aria-invalid={Boolean(errors.durationMinutes)} aria-describedby={errors.durationMinutes ? 'duration-error' : undefined} />
        {#if errors.durationMinutes}<p id="duration-error" class={fieldError} role="alert">{errors.durationMinutes}</p>{/if}
      </div>
      {#if message}<p role="alert" class="text-sm text-red-700">{message}</p>{/if}
      <div class="flex justify-end gap-3">
        <button type="button" class="rounded-lg border border-stone-300 px-4" onclick={() => dialog.close()}>Cancel</button>
        <button type="submit" class={primaryButton}>{saving ? 'Saving…' : 'Create'}</button>
      </div>
    </fieldset>
  </form>
</dialog>
