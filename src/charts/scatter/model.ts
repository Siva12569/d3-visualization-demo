import { max } from 'd3-array';
import {
  symbolCircle,
  symbolDiamond,
  symbolSquare,
  symbolTriangle,
  type SymbolType,
} from 'd3-shape';
import type { CampaignRecord } from '../../types/chart-data';
import { isFiniteNumber, isNonEmptyString, uniqueBy } from '../shared/data';

/** Keeps records with an id, a channel and finite coordinates; one point per id. */
export function sanitizeCampaigns(data: readonly CampaignRecord[]): CampaignRecord[] {
  return uniqueBy(
    data.filter(
      (d) =>
        isNonEmptyString(d.id) &&
        isNonEmptyString(d.channel) &&
        isFiniteNumber(d.adSpend) &&
        isFiniteNumber(d.revenue),
    ),
    (d) => d.id,
  );
}

/** Channels in order of first appearance, so each keeps its colour and shape regardless of rank. */
export function channelsOf(data: readonly CampaignRecord[]): string[] {
  return Array.from(new Set(data.map((d) => d.channel)));
}

/** Shape is a second cue next to colour, so channels stay distinguishable without colour vision. */
export const CHANNEL_SYMBOLS: readonly SymbolType[] = [
  symbolCircle,
  symbolSquare,
  symbolTriangle,
  symbolDiamond,
];

/** Upper axis bound for a field: its maximum plus 5% headroom, never below zero. */
export function axisCeiling(
  data: readonly CampaignRecord[],
  accessor: (d: CampaignRecord) => number,
): number {
  return Math.max(0, (max(data, accessor) ?? 0) * 1.05);
}
