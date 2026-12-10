import { describe, expect, it } from 'vitest';
import { trafficSources } from '../../data';
import { CHART_COLORS } from '../shared/theme';
import { labelInk, toDonutModel } from './model';

describe('donut model', () => {
  it('computes the total and each share', () => {
    const model = toDonutModel(trafficSources);
    expect(model.total).toBe(100);
    expect(model.items).toHaveLength(7);
    expect(model.items[0]?.share).toBeCloseTo(0.31);
    expect(model.items.reduce((acc, d) => acc + d.share, 0)).toBeCloseTo(1);
  });

  it('drops zero, negative and non-finite values', () => {
    const model = toDonutModel([
      { category: 'A', value: 3 },
      { category: 'B', value: 0 },
      { category: 'C', value: -2 },
      { category: 'D', value: Number.POSITIVE_INFINITY },
      { category: 'E', value: 1 },
    ]);
    expect(model.items.map((d) => d.category)).toEqual(['A', 'E']);
    expect(model.items[0]?.share).toBeCloseTo(0.75);
  });

  it('handles an empty dataset without dividing by zero', () => {
    expect(toDonutModel([])).toEqual({ total: 0, items: [] });
  });

  it('uses dark text on light fills and white on dark fills', () => {
    expect(labelInk('#f2a600')).toBe(CHART_COLORS.inkStrong);
    expect(labelInk('#6a4ce2')).toBe('#ffffff');
  });
});
