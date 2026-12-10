import { max } from 'd3-array';
import type { SalesRecord } from '../../types/chart-data';
import { isFiniteNumber, isNonEmptyString, uniqueBy } from '../shared/data';

/** Keeps records with a category name and a finite, non-negative value; one bar per category. */
export function sanitizeSales(data: readonly SalesRecord[]): SalesRecord[] {
  return uniqueBy(
    data.filter((d) => isNonEmptyString(d.category) && isFiniteNumber(d.sales) && d.sales >= 0),
    (d) => d.category,
  );
}

/** Minimum horizontal space a category label needs before labels rotate. */
const MIN_LABEL_SLOT = 72;
/** Horizontal space taken by the y axis and side margins. */
const HORIZONTAL_CHROME = 80;

/** Rotate category labels when the columns are too narrow to fit them horizontally. */
export function shouldRotateLabels(width: number, categoryCount: number): boolean {
  if (categoryCount === 0) return false;
  return (width - HORIZONTAL_CHROME) / categoryCount < MIN_LABEL_SLOT;
}

/** Upper bound of the value axis: the maximum plus 8% headroom for value labels. */
export function salesCeiling(data: readonly SalesRecord[]): number {
  return Math.max(0, (max(data, (d) => d.sales) ?? 0) * 1.08);
}

/**
 * SVG path for a bar with rounded top corners only, so it stays anchored flat on the
 * baseline. Uses a fixed command sequence so D3 can interpolate between heights.
 */
export function roundedTopBarPath(
  width: number,
  top: number,
  base: number,
  radius: number,
): string {
  const w = Math.max(0, width);
  const r = Math.max(0, Math.min(radius, w / 2, base - top));
  const n = (value: number) => String(value);
  return `M0,${n(base)}V${n(top + r)}Q0,${n(top)} ${n(r)},${n(top)}H${n(w - r)}Q${n(w)},${n(top)} ${n(w)},${n(top + r)}V${n(base)}Z`;
}
