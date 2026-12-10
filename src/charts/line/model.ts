import { bisector, extent, max } from 'd3-array';
import type { RevenuePoint } from '../../types/chart-data';
import { isFiniteNumber } from '../shared/data';
import { parseIsoDate } from '../shared/format';

export interface TimePoint {
  /** The source date string; stable key for data joins. */
  readonly key: string;
  readonly date: Date;
  readonly value: number;
}

/**
 * Converts raw records into a chronologically sorted series. Records with an unparseable
 * date or a non-finite value are dropped rather than plotted at NaN; duplicate dates keep
 * the first record.
 */
export function toTimeSeries(data: readonly RevenuePoint[]): TimePoint[] {
  const seen = new Set<string>();
  const points: TimePoint[] = [];
  for (const record of data) {
    const date = parseIsoDate(record.date);
    if (!date || !isFiniteNumber(record.revenue) || seen.has(record.date)) continue;
    seen.add(record.date);
    points.push({ key: record.date, date, value: record.revenue });
  }
  return points.sort((a, b) => a.date.getTime() - b.date.getTime());
}

export function dateExtent(points: readonly TimePoint[]): [Date, Date] | null {
  // d3 returns [undefined, undefined] for an empty series, otherwise two dates.
  const [min, maxDate] = extent(points, (d) => d.date);
  return min === undefined ? null : [min, maxDate];
}

/** Upper bound of the value axis: the series maximum plus 10% headroom, never below zero. */
export function valueCeiling(points: readonly TimePoint[]): number {
  return Math.max(0, (max(points, (d) => d.value) ?? 0) * 1.1);
}

const byDate = bisector<TimePoint, Date>((d) => d.date);

/** The point whose date is closest to `date`; `undefined` for an empty series. */
export function nearestPoint(points: readonly TimePoint[], date: Date): TimePoint | undefined {
  if (points.length === 0) return undefined;
  return points[byDate.center(points, date)];
}

/** On narrow charts, label every other month to avoid overlapping ticks. */
export function tickDates(points: readonly TimePoint[], compact: boolean): Date[] {
  return points.filter((_, index) => !compact || index % 2 === 0).map((d) => d.date);
}
