const UNITLESS_INTERVAL_REGEX = /^\d+(?:\.\d+)?$/;
// Like Grafana, ignores anything after the unit.
const INTERVAL_REGEX = /^(\d+(?:\.\d+)?)(ms|[Mwdhmsy])/;
const UNIT_MS: Record<string, number> = {
  y: 31_536_000_000,
  M: 2_592_000_000,
  w: 604_800_000,
  d: 86_400_000,
  h: 3_600_000,
  m: 60_000,
  s: 1_000,
  ms: 1,
};
const LABEL_UNITS = ['h', 'm', 's'];

/**
 * Returns the label that Grafana shows for an interval, such as "1m" for "60s". Grafana reads a number without a
 * unit as seconds and drops the decimal part of the number. The label uses the largest unit, up to hours, that
 * divides the interval.
 */
export function toIntervalLabel(value: string): string {
  const unitless = UNITLESS_INTERVAL_REGEX.test(value.trim());
  const match = unitless ? undefined : INTERVAL_REGEX.exec(value);
  if (!unitless && !match) {
    throw new Error(`"${value}" isn't an interval, such as "5m".`);
  }

  const [count, unit] = match ? [match[1], match[2]] : [value, 's'];
  const ms = parseInt(count, 10) * UNIT_MS[unit];
  if (ms === 0) {
    throw new Error(`The interval must be greater than 0, but Grafana reads "${value}" as 0.`);
  }
  const labelUnit = LABEL_UNITS.find((key) => ms % UNIT_MS[key] === 0) ?? 'ms';
  return `${ms / UNIT_MS[labelUnit]}${labelUnit}`;
}
