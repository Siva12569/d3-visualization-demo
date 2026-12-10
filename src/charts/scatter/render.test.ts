import { fireEvent } from '@testing-library/react';
import { symbolCircle } from 'd3-shape';
import { afterEach, describe, expect, it } from 'vitest';
import { adSpendRevenue } from '../../data';
import { createChartHost, queryAll, SIZE } from '../../test/render-utils';
import { renderScatterPlot } from './render';

let host = createChartHost();

afterEach(() => {
  host.dispose();
  host = createChartHost();
});

const draw = (width: number = SIZE.width) =>
  renderScatterPlot(host.svg, adSpendRevenue, {
    size: { width, height: SIZE.height },
    xTitle: 'Spend',
    yTitle: 'Revenue',
    color: () => '#257de0',
    shape: () => symbolCircle,
    tooltip: host.tooltip,
  });

describe('renderScatterPlot', () => {
  it('draws one keyed, focusable point per campaign', () => {
    draw();
    const points = queryAll(host.svg, 'g.point');
    expect(points).toHaveLength(12);
    expect(points[0]?.getAttribute('aria-label')).toBe(
      'Campaign P-101, Search: ad spend $12K, revenue $38K',
    );
  });

  it('shows id, spend, revenue and channel on focus', () => {
    draw();
    const point = host.svg.querySelector('g.point');
    if (!point) throw new Error('point missing');
    fireEvent.focus(point);
    expect(host.tooltip.show).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Campaign P-101',
        rows: [
          { label: 'Ad spend', value: '$12K' },
          { label: 'Revenue', value: '$38K' },
          { label: 'Channel', value: 'Search' },
        ],
      }),
    );
  });

  it('labels both axes', () => {
    draw();
    expect(queryAll(host.svg, 'g.axis-titles text').map((t) => t.textContent)).toEqual([
      'Spend',
      'Revenue',
    ]);
  });

  it('does not duplicate points across resizes', () => {
    draw()();
    draw(360);
    expect(queryAll(host.svg, 'g.point')).toHaveLength(12);
  });
});
