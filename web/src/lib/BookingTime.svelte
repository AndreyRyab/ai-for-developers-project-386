<script lang="ts">
  import { dateFormatter, timeFormatter } from './date-time';
  import type { TimeInterval } from '../sdk';

  let { interval, baseTimeZone }: { interval: TimeInterval; baseTimeZone: string } = $props();
  const date = $derived(dateFormatter(baseTimeZone));
  const time = $derived(timeFormatter(baseTimeZone));
</script>

<p>{date.format(new Date(interval.start))} · <time datetime={interval.start}>{time.format(new Date(interval.start))}</time>–<time datetime={interval.end}>{time.format(new Date(interval.end))}</time> · {baseTimeZone}</p>
