<script lang="ts">
  import { onMount } from 'svelte';
  import { listMeetingTypes, type MeetingType } from '../sdk';
  import CreateMeetingType from './CreateMeetingType.svelte';

  let meetingTypes = $state<MeetingType[]>([]);
  let status = $state('Loading meeting types…');

  onMount(async () => {
    try {
      const { data } = await listMeetingTypes({ throwOnError: true });
      meetingTypes = data;
      status = '';
    } catch {
      status = 'Meeting types could not be loaded.';
    }
  });
</script>

<section class="mt-8" aria-labelledby="meeting-types">
  <h2 id="meeting-types" class="text-xl font-semibold">Meeting types</h2>
  {#if status}
    <p class="mt-3 text-stone-600" role="status">{status}</p>
  {:else}
    <ul class="mt-3 divide-y divide-stone-200 border-y border-stone-200">
      {#each meetingTypes as meetingType (meetingType.id)}
        <li class="flex items-baseline justify-between gap-4 py-3">
          <span class="font-medium">{meetingType.title}</span>
          <span class="shrink-0 text-stone-600">{meetingType.durationMinutes} {meetingType.durationMinutes === 1 ? 'minute' : 'minutes'}</span>
        </li>
      {/each}
    </ul>
    <CreateMeetingType oncreate={(saved) => meetingTypes.push(saved)} />
  {/if}
</section>
