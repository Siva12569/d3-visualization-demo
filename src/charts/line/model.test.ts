import { describe, expect, it } from 'vitest';
import { monthlyRevenue } from '../../data';
import { dateExtent, nearestPoint, tickDates, toTimeSeries, valueCeiling } from './model';

describe('line model', () => {
  it('parses every supplied month', () => {
    const points = toTimeSeries(monthlyRevenue);
    expect(points).toHaveLength(12);
    expect(points[0]?.value).toBe(42);
  });

  it('drops invalid dates, non-finite values and duplicates, and sorts by date', () => {
    const points = toTimeSeries([
      { date: '2025-03-01', revenue: 3 },
      { date: 'bad', revenue: 1 },
      { date: '2025-01-01', revenue: Number.NaN },
      { date: '2025-02-01', revenue: 2 },
      { date: '2025-02-01', revenue: 99 },
    ]);
    expect(points.map((p) => [p.key, p.value])).toEqual([
      ['2025-02-01', 2],
      ['2025-03-01', 3],
    ]);
  });

  it('handles an empty series', () => {
    expect(dateExtent([])).toBeNull();
    expect(valueCeiling([])).toBe(0);
    expect(nearestPoint([], new Date())).toBeUndefined();
  });

  it('finds the nearest point to a date', () => {
    const points = toTimeSeries(monthlyRevenue);
    const nearest = nearestPoint(points, new Date(Date.UTC(2025, 5, 12)));
    expect(nearest?.key).toBe('2025-06-01');
  });

  it('adds headroom above the maximum', () => {
    expect(valueCeiling(toTimeSeries(monthlyRevenue))).toBeCloseTo(100.1);
  });

  it('thins tick labels on compact charts', () => {
    const points = toTimeSeries(monthlyRevenue);
    expect(tickDates(points, false)).toHaveLength(12);
    expect(tickDates(points, true)).toHaveLength(6);
  });
});
