import { describe, expect, it } from 'vitest';
import { isFiniteNumber, isNonEmptyString, uniqueBy } from './data';
import { getDimensions, hasArea } from './dimensions';
import {
  formatInteger,
  formatMonthYear,
  formatPercent,
  formatUsdThousands,
  parseIsoDate,
} from './format';

describe('format', () => {
  it('formats USD thousands with grouping', () => {
    expect(formatUsdThousands(42)).toBe('$42K');
    expect(formatUsdThousands(1250)).toBe('$1,250K');
  });

  it('formats integers and percentages', () => {
    expect(formatInteger(12345)).toBe('12,345');
    expect(formatPercent(0.31)).toBe('31%');
  });

  it('parses ISO dates in UTC so the month never shifts', () => {
    const date = parseIsoDate('2025-01-01');
    expect(date?.toISOString()).toBe('2025-01-01T00:00:00.000Z');
    expect(date && formatMonthYear(date)).toBe('January 2025');
  });

  it('returns null for an invalid date', () => {
    expect(parseIsoDate('not-a-date')).toBeNull();
  });
});

describe('data guards', () => {
  it('accepts only finite numbers', () => {
    expect(isFiniteNumber(3)).toBe(true);
    expect(isFiniteNumber(Number.NaN)).toBe(false);
    expect(isFiniteNumber(Infinity)).toBe(false);
    expect(isFiniteNumber('3')).toBe(false);
  });

  it('rejects blank strings', () => {
    expect(isNonEmptyString('a')).toBe(true);
    expect(isNonEmptyString('   ')).toBe(false);
  });

  it('keeps the first item per key', () => {
    const items = [
      { k: 'a', v: 1 },
      { k: 'b', v: 2 },
      { k: 'a', v: 3 },
    ];
    expect(uniqueBy(items, (d) => d.k)).toEqual([
      { k: 'a', v: 1 },
      { k: 'b', v: 2 },
    ]);
  });
});

describe('dimensions', () => {
  it('applies the margin convention', () => {
    const dims = getDimensions(
      { width: 500, height: 300 },
      { top: 10, right: 20, bottom: 30, left: 40 },
    );
    expect(dims.innerWidth).toBe(440);
    expect(dims.innerHeight).toBe(260);
  });

  it('never returns a negative plot area', () => {
    const dims = getDimensions(
      { width: 20, height: 20 },
      { top: 30, right: 30, bottom: 30, left: 30 },
    );
    expect(dims.innerWidth).toBe(0);
    expect(dims.innerHeight).toBe(0);
  });

  it('detects an unmeasured container', () => {
    expect(hasArea({ width: 0, height: 100 })).toBe(false);
    expect(hasArea({ width: 10, height: 10 })).toBe(true);
  });
});
