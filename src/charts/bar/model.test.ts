import { describe, expect, it } from 'vitest';
import { salesByCategory } from '../../data';
import { roundedTopBarPath, salesCeiling, sanitizeSales, shouldRotateLabels } from './model';

describe('bar model', () => {
  it('keeps all supplied categories in order', () => {
    expect(sanitizeSales(salesByCategory).map((d) => d.category)).toEqual(
      salesByCategory.map((d) => d.category),
    );
  });

  it('removes invalid, negative and duplicate records', () => {
    const result = sanitizeSales([
      { category: 'A', sales: 1 },
      { category: '', sales: 5 },
      { category: 'B', sales: -1 },
      { category: 'C', sales: Number.NaN },
      { category: 'A', sales: 9 },
    ]);
    expect(result).toEqual([{ category: 'A', sales: 1 }]);
  });

  it('rotates labels only when columns are narrow', () => {
    expect(shouldRotateLabels(1200, 12)).toBe(false);
    expect(shouldRotateLabels(400, 12)).toBe(true);
    expect(shouldRotateLabels(400, 0)).toBe(false);
  });

  it('adds headroom above the tallest bar', () => {
    expect(salesCeiling(salesByCategory)).toBeCloseTo(168.48);
    expect(salesCeiling([])).toBe(0);
  });

  it('builds a bar path anchored on the baseline', () => {
    expect(roundedTopBarPath(20, 50, 100, 4)).toBe('M0,100V54Q0,50 4,50H16Q20,50 20,54V100Z');
  });

  it('clamps the radius for zero-height bars so the path stays valid', () => {
    expect(roundedTopBarPath(20, 100, 100, 4)).toBe('M0,100V100Q0,100 0,100H20Q20,100 20,100V100Z');
  });
});
