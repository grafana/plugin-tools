import { describe, it, expect } from 'vitest';
import { toRelativeTimeLabel } from './relativeTime';

describe('relativeTime', () => {
  describe('toRelativeTimeLabel', () => {
    it('keeps a label that already uses the largest unit', () => {
      expect(toRelativeTimeLabel('now')).toBe('now');
      expect(toRelativeTimeLabel('now-1h')).toBe('now-1h');
      expect(toRelativeTimeLabel('now-90s')).toBe('now-90s');
      expect(toRelativeTimeLabel('now+5m')).toBe('now+5m');
    });

    it('uses the largest unit that divides the time', () => {
      expect(toRelativeTimeLabel('now-60m')).toBe('now-1h');
      expect(toRelativeTimeLabel('now-90m')).toBe('now-90m');
      expect(toRelativeTimeLabel('now-24h')).toBe('now-1d');
      expect(toRelativeTimeLabel('now-14d')).toBe('now-2w');
      expect(toRelativeTimeLabel('now-3600s')).toBe('now-1h');
    });

    it('returns now for a zero offset', () => {
      expect(toRelativeTimeLabel('now-0m')).toBe('now');
    });

    it('throws for a time that is not relative to now', () => {
      expect(() => toRelativeTimeLabel('2020-01-01 00:00:00')).toThrow(/isn't a time relative to now/);
      expect(() => toRelativeTimeLabel('1h')).toThrow(/isn't a time relative to now/);
      expect(() => toRelativeTimeLabel('now-1M')).toThrow(/isn't a time relative to now/);
      expect(() => toRelativeTimeLabel('now-1h/d')).toThrow(/isn't a time relative to now/);
    });
  });
});
