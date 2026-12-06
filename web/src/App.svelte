<script lang="ts">
  import { onMount } from 'svelte';
  import { CalendarDays, Check, ChevronDown, Clock3, Globe2, Plus, X } from '@lucide/svelte';
  import { bookMeeting, createMeetingType, getAvailability, listMeetingTypes, type MeetingType, type WorkingDay } from './sdk';

  let types = $state<MeetingType[]>([]);
  let selected = $state<MeetingType>();
  let days = $state<WorkingDay[]>([]);
  let expanded = $state('');
  let loading = $state(true);
  let loadError = $state('');
  let notice = $state('');
  let requestNumber = 0;

  let dialog: globalThis.HTMLDialogElement;
  let mode = $state<'book' | 'create'>('book');
  let start = $state('');
  let title = $state('');
  let description = $state('');
  let duration = $state<number | undefined>(15);
  let saving = $state(false);
  let formError = $state('');

  const dateLabel = new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'short', day: 'numeric', timeZone: 'UTC',
  });
  const monthLabel = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });
  const timeLabel = (iso: string) => iso.slice(11, 16);

  async function loadTimes(type: MeetingType, keepDate = '') {
    const request = ++requestNumber;
    selected = type;
    loading = true;
    loadError = '';
    try {
      const { data } = await getAvailability({ path: { id: type.id }, throwOnError: true });
      if (request !== requestNumber) return;
      days = data;
      expanded = data.find((day) => day.date === keepDate)?.date
        ?? data.find((day) => day.times.some((time) => !time.occupied))?.date ?? '';
    } catch {
      if (request === requestNumber) loadError = 'Available times could not be loaded.';
    } finally {
      if (request === requestNumber) loading = false;
    }
  }

  async function initialize() {
    loading = true;
    loadError = '';
    try {
      const { data } = await listMeetingTypes({ throwOnError: true });
      types = data;
      if (data[0]) await loadTimes(data[0]);
      else loading = false;
    } catch {
      loadError = 'Meeting types could not be loaded.';
      loading = false;
    }
  }

  onMount(() => { void initialize(); });

  function openForm(action: 'book' | 'create', time = '') {
    mode = action;
    start = time;
    title = '';
    description = '';
    duration = 15;
    formError = '';
    notice = '';
    dialog.showModal();
  }

  async function submit(event: globalThis.SubmitEvent) {
    event.preventDefault();
    if (saving || !title.trim() || !description.trim()) return;
    saving = true;
    formError = '';
    const details = { title: title.trim(), description: description.trim() };
    try {
      if (mode === 'create' && duration !== undefined) {
        const { data } = await createMeetingType({ body: { ...details, durationMinutes: duration }, throwOnError: true });
        types = [...types, data];
        dialog.close();
        notice = `${data.title} is ready to book.`;
        await loadTimes(data);
      } else if (selected) {
        const result = await bookMeeting({ body: { ...details, meetingTypeId: selected.id, start } });
        if (!result.response?.ok && result.response?.status !== 409) {
          formError = 'The booking could not be saved. Please try again.';
          return;
        }
        dialog.close();
        if (result.response.ok) {
          notice = `Booked ${details.title} for ${dateLabel.format(new Date(start))} at ${timeLabel(start)} UTC.`;
        }
        await loadTimes(selected, start.slice(0, 10));
      }
    } catch {
      formError = 'Your changes could not be saved. Please try again.';
    } finally {
      saving = false;
    }
  }
</script>

<header class="masthead">
  <div class="bar">
    <div class="brand"><span class="brand-mark"><CalendarDays size={21} /></span>Call Calendar</div>
    <button class="owner-action" onclick={() => openForm('create')} disabled={!types.length || saving}>
      <Plus size={16} /> Create a new meeting type
    </button>
  </div>
</header>

<main class="page">
  <h1>Book a call</h1>
  <p class="intro">Choose a meeting type and a time that works for you.</p>
  {#if notice}<p class="notice" role="status"><Check size={17} /> {notice}</p>{/if}
  <div class="layout">
    <aside>
      <h2>Meeting type</h2>
      <div class="type-list">
        {#each types as type (type.id)}
          <button class="type-card" class:active={selected?.id === type.id} aria-pressed={selected?.id === type.id}
            onclick={() => { notice = ''; void loadTimes(type); }}>
            <span class="type-heading">{type.title}<span class="radio-dot"></span></span>
            <span class="duration"><Clock3 size={14} /> {type.durationMinutes} min</span>
            <span class="type-description">{type.description}</span>
          </button>
        {/each}
      </div>
      <div class="working-hours">
        <Clock3 size={17} />
        <div><h3>Working hours</h3><p>Monday–Friday<br /> 09:00–18:00 UTC</p></div>
      </div>
    </aside>
    <section class="availability" aria-label="Available times" aria-busy={loading}>
      <div class="section-heading"><h2>Available times</h2><span class="timezone"><Globe2 size={15} /> UTC</span></div>
      {#if loadError}
        <p role="alert">{loadError} <button class="retry" onclick={() => selected ? loadTimes(selected) : initialize()}>Try again</button></p>
      {:else if loading}
        <p role="status">Loading availability…</p>
      {:else}
        {#if !days.some((day) => day.times.some((time) => !time.occupied))}
          <p class="empty">No openings for this meeting type in the next 14 days.</p>
        {/if}
        <div class="days">
          {#each days as day (day.date)}
            {@const date = new Date(day.date)}
            {@const count = day.times.filter((time) => !time.occupied).length}
            <article class="day" class:expanded={expanded === day.date}>
              <button class="day-toggle" aria-expanded={expanded === day.date} aria-controls={'times-' + day.date}
                onclick={() => { expanded = expanded === day.date ? '' : day.date; }}>
                <span class="date-tile" aria-hidden="true"><span>{monthLabel.format(date)}</span>{day.date.slice(-2)}</span>
                <span class="day-label"><strong>{dateLabel.format(date)}</strong><small>{count} {count === 1 ? 'opening' : 'openings'}</small></span>
                <ChevronDown class="chevron" size={18} />
              </button>
              <div id={'times-' + day.date} hidden={expanded !== day.date}>
                {#if expanded === day.date}
                <div class="time-grid">
                  {#each day.times as time (time.start)}
                    <button class="time" disabled={time.occupied || saving} onclick={() => openForm('book', time.start)}>
                      {timeLabel(time.start)}{#if time.occupied}<small>Occupied</small>{/if}
                    </button>
                  {:else}
                    <p class="empty">No start times available.</p>
                  {/each}
                </div>
                {/if}
              </div>
            </article>
          {/each}
        </div>
      {/if}
    </section>
  </div>
</main>

<dialog bind:this={dialog} aria-labelledby="dialog-title" oncancel={(event) => { if (saving) event.preventDefault(); }}>
  <div class="dialog-heading">
    <h2 id="dialog-title">{mode === 'create' ? 'Create a new meeting type' : 'Book a meeting'}</h2>
    <button class="close" aria-label="Close dialog" disabled={saving} onclick={() => dialog.close()}><X size={20} /></button>
  </div>
  {#if mode === 'book' && start}
    <p class="booking-summary">{selected?.title} · {selected?.durationMinutes} min<br />{dateLabel.format(new Date(start))} at {timeLabel(start)} UTC</p>
  {/if}
  <form onsubmit={submit}>
    <label>Title<input required bind:value={title} /></label>
    <label>Description<textarea required rows="3" bind:value={description}></textarea></label>
    {#if mode === 'create'}<label>Duration (minutes)<input type="number" min="1" step="1" max={Number.MAX_SAFE_INTEGER} required bind:value={duration} /></label>{/if}
    {#if formError}<p role="alert">{formError}</p>{/if}
    <div class="form-actions">
      <button type="button" class="secondary" disabled={saving} onclick={() => dialog.close()}>Cancel</button>
      <button class="primary" disabled={saving || !title.trim() || !description.trim()}>{mode === 'create' ? 'Create' : 'Confirm booking'}</button>
    </div>
  </form>
</dialog>
