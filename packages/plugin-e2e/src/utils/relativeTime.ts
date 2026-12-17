const RELATIVE_TIME_REGEX = /^now$|^now([-+])(\d{1,10})([wdhms])$/;

const UNIT_SECONDS: Record<string, number> = {
  w: 604_800,
  d: 86_400,
  h: 3_600,
  m: 60,
  s: 1,
};

/**
 * Returns the label that the relative time range picker shows for `value`. The picker stores the time in seconds
 * and labels it with the largest unit that divides it, so `now-60m` shows as `now-1h`.
 *
 * @throws when `value` isn't a time relative to now
 */
export function toRelativeTimeLabel(value: string): string {
  const match = RELATIVE_TIME_REGEX.exec(value);
  if (!match) {
    throw new Error(`"${value}" isn't a time relative to now, such as "now-1h".`);
  }

  const [, sign, amount, unit] = match;
  if (!sign) {
    return 'now';
  }

  const seconds = parseInt(amount, 10) * UNIT_SECONDS[unit];
  if (seconds === 0) {
    return 'now';
  }

  const largestUnit = Object.keys(UNIT_SECONDS).find((key) => seconds % UNIT_SECONDS[key] === 0) ?? 's';
  return `now${sign}${seconds / UNIT_SECONDS[largestUnit]}${largestUnit}`;
}
