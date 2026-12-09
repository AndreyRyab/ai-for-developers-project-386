<script lang="ts">
  import type { TimeInterval } from '../sdk';

  let { interval, baseTimeZone }: { interval: TimeInterval; baseTimeZone: string } = $props();
  const date = $derived(new Intl.DateTimeFormat('en-US', {
    weekday: 'long', month: 'long', day: 'numeric', timeZone: baseTimeZone,
  }));
  const time = $derived(new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23', timeZone: baseTimeZone,
  }));
</script>

<p>{date.format(new Date(interval.start))} · <time datetime={interval.start}>{time.format(new Date(interval.start))}</time>–<time datetime={interval.end}>{time.format(new Date(interval.end))}</time> · {baseTimeZone}</p>
