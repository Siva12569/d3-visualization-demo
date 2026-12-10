import { describe, expect, it } from 'vitest';
import { adSpendRevenue } from '../../data';
import { axisCeiling, channelsOf, sanitizeCampaigns } from './model';

describe('scatter model', () => {
  it('lists channels in order of first appearance', () => {
    expect(channelsOf(adSpendRevenue)).toEqual(['Search', 'Social', 'Email', 'Display']);
  });

  it('removes incomplete records and duplicate ids', () => {
    const result = sanitizeCampaigns([
      { id: 'P-1', adSpend: 1, revenue: 2, channel: 'Search' },
      { id: 'P-1', adSpend: 9, revenue: 9, channel: 'Search' },
      { id: '', adSpend: 1, revenue: 2, channel: 'Search' },
      { id: 'P-2', adSpend: Number.NaN, revenue: 2, channel: 'Email' },
      { id: 'P-3', adSpend: 1, revenue: 2, channel: ' ' },
    ]);
    expect(result.map((d) => d.id)).toEqual(['P-1']);
  });

  it('adds headroom to each axis', () => {
    expect(axisCeiling(adSpendRevenue, (d) => d.adSpend)).toBeCloseTo(68.25);
    expect(axisCeiling([], (d) => d.revenue)).toBe(0);
  });
});
