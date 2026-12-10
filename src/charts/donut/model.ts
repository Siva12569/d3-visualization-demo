import { sum } from 'd3-array';
import { hcl } from 'd3-color';
import type { TrafficSource } from '../../types/chart-data';
import { isFiniteNumber, isNonEmptyString, uniqueBy } from '../shared/data';
import { CHART_COLORS } from '../shared/theme';

export interface DonutDatum extends TrafficSource {
  /** Fraction of the total, 0–1. */
  readonly share: number;
}

export interface DonutModel {
  readonly items: readonly DonutDatum[];
  readonly total: number;
}

/**
 * Keeps positive, finite values with a category (zero-size segments cannot be hovered or
 * focused) and computes each item's share of the total.
 */
export function toDonutModel(data: readonly TrafficSource[]): DonutModel {
  const valid = uniqueBy(
    data.filter((d) => isNonEmptyString(d.category) && isFiniteNumber(d.value) && d.value > 0),
    (d) => d.category,
  );
  const total = sum(valid, (d) => d.value);
  return {
    total,
    items: valid.map((d) => ({ ...d, share: total > 0 ? d.value / total : 0 })),
  };
}

/** Lightness (CIE L*) above which dark text is more legible than white on a fill. */
const LIGHT_FILL_THRESHOLD = 55;

/** Picks dark or white label text for a segment fill so the percentage stays legible. */
export function labelInk(fill: string): string {
  return hcl(fill).l > LIGHT_FILL_THRESHOLD ? CHART_COLORS.inkStrong : '#ffffff';
}

/** Segments narrower than this (radians) get no in-segment label; legend and tooltip cover them. */
export const MIN_LABEL_ANGLE = 0.32;
