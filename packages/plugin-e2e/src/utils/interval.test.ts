import { describe, it, expect } from 'vitest';
import { toIntervalLabel } from './interval';

describe('interval', () => {
  describe('toIntervalLabel', () => {
    it('keeps a label that already uses the largest unit', () => {
      expect(toIntervalLabel('5m')).toBe('5m');
      expect(toIntervalLabel('90s')).toBe('90s');
      expect(toIntervalLabel('1500ms')).toBe('1500ms');
      expect(toIntervalLabel('36h')).toBe('36h');
    });

    it('uses the largest unit up to hours that divides the interval', () => {
      expect(toIntervalLabel('60s')).toBe('1m');
      expect(toIntervalLabel('120m')).toBe('2h');
      expect(toIntervalLabel('1000ms')).toBe('1s');
      expect(toIntervalLabel('1d')).toBe('24h');
      expect(toIntervalLabel('1w')).toBe('168h');
      expect(toIntervalLabel('1M')).toBe('720h');
      expect(toIntervalLabel('1y')).toBe('8760h');
    });

    it('reads a number without a unit as seconds', () => {
      expect(toIntervalLabel('5')).toBe('5s');
      expect(toIntervalLabel('300')).toBe('5m');
      expect(toIntervalLabel(' 5 ')).toBe('5s');
    });

    it('drops the decimal part of the number', () => {
      expect(toIntervalLabel('1.5m')).toBe('1m');
      expect(toIntervalLabel('2.9')).toBe('2s');
    });

    it('ignores anything after the unit', () => {
      expect(toIntervalLabel('5m ')).toBe('5m');
    });

    it('throws for a value that is not an interval', () => {
      expect(() => toIntervalLabel('')).toThrow(/isn't an interval/);
      expect(() => toIntervalLabel('abc')).toThrow(/isn't an interval/);
      expect(() => toIntervalLabel('5 minutes')).toThrow(/isn't an interval/);
      expect(() => toIntervalLabel(' 5m')).toThrow(/isn't an interval/);
      expect(() => toIntervalLabel('-5m')).toThrow(/isn't an interval/);
    });

    it('throws for an interval of 0', () => {
      expect(() => toIntervalLabel('0')).toThrow(/must be greater than 0/);
      expect(() => toIntervalLabel('0m')).toThrow(/must be greater than 0/);
      expect(() => toIntervalLabel('0.5m')).toThrow(/must be greater than 0/);
    });
  });
});
