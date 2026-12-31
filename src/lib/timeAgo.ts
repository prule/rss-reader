// Relative "time ago" computed from an absolute timestamp at display time,
// replacing the mock's frozen strings.
const MIN = 60_000;
const HOUR = 3_600_000;
const DAY = 86_400_000;
const WEEK = 604_800_000;

/** Compact units, such as "5m". English, like the rest of the app's text. */
function compact(value: number, unit: 'minute' | 'hour' | 'day' | 'week'): string {
  return new Intl.NumberFormat('en', {
    style: 'unit',
    unit,
    unitDisplay: 'narrow',
    useGrouping: false,
  }).format(Math.floor(value));
}

export function timeAgo(publishedAt: number | null, now: number = Date.now()): string {
  if (publishedAt == null) return '';
  const diff = now - publishedAt;
  if (diff < MIN) {
    return new Intl.RelativeTimeFormat('en', { numeric: 'auto' }).format(0, 'second'); // "now"
  }
  if (diff < HOUR) return compact(diff / MIN, 'minute');
  if (diff < DAY) return compact(diff / HOUR, 'hour');
  if (diff < WEEK) return compact(diff / DAY, 'day');
  return compact(diff / WEEK, 'week');
}
