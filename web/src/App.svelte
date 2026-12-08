<script lang="ts">
  import { onMount } from 'svelte';
  import { ArrowLeft, ArrowRight, CalendarDays } from '@lucide/svelte';
  import { Badge } from '$lib/components/ui/badge';
  import OwnerCalendar from './lib/OwnerCalendar.svelte';
  import { getHealth } from './sdk';

  const destinations = [
    {
      path: '/owner',
      label: 'Go as a calendar owner',
      title: 'Calendar owner',
    },
    {
      path: '/booking',
      label: 'Go as a visitor',
      title: 'Book a meeting',
      description: 'You’ll be able to choose an available time and book a call here.',
    },
  ];
  const path = globalThis.location.pathname.replace(/\/$/, '');
  const destination = destinations.find((page) => page.path === path);

  let status = $state('Connecting to API…');

  onMount(async () => {
    if (destination) return;

    try {
      const { data } = await getHealth({ throwOnError: true });
      status = data.status === 'ok' ? 'API connected' : 'API unavailable';
    } catch {
      status = 'API unavailable';
    }
  });
</script>

<svelte:head>
  <title>{destination ? `${destination.title} · Call Calendar` : 'Call Calendar'}</title>
</svelte:head>

<main class="grid min-h-svh place-items-center bg-stone-50 px-4 py-10 text-stone-950">
  <section class="w-full {destination?.path === '/owner' ? 'max-w-5xl' : 'max-w-xl'} rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-12">
    <div class="mb-8 inline-flex rounded-2xl bg-teal-50 p-3 text-teal-800">
      <CalendarDays size={32} aria-hidden="true" />
    </div>
    <h1 class="text-4xl font-semibold tracking-tight sm:text-5xl">{destination?.title ?? 'Call Calendar'}</h1>
    {#if destination?.path === '/owner'}
      <OwnerCalendar />
    {:else}
      <p class="mt-4 text-lg leading-relaxed text-stone-600">
        {destination?.description ?? 'The calendar owner shares available meeting times so visitors can choose a time to call.'}
      </p>
    {/if}
    {#if destination}
      <a class="mt-8 inline-flex items-center gap-2 font-medium text-teal-800 underline underline-offset-4" href="/">
        <ArrowLeft size={16} aria-hidden="true" /> Back to home
      </a>
    {:else}
      <nav aria-label="Choose how to use Call Calendar" class="mt-8 flex flex-col gap-3 sm:flex-row">
        {#each destinations as page (page.path)}
          <a
            href={page.path}
            class="inline-flex min-h-11 items-center justify-between gap-3 rounded-lg bg-teal-800 px-4 py-3 text-sm font-semibold text-white hover:bg-teal-900 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-teal-800"
          >
            {page.label} <ArrowRight size={16} aria-hidden="true" />
          </a>
        {/each}
      </nav>
      <div class="mt-8 border-t border-stone-100 pt-4">
        <Badge variant="secondary" role="status">{status}</Badge>
      </div>
    {/if}
  </section>
</main>
