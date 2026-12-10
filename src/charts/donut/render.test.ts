import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { trafficSources } from '../../data';
import { createChartHost, queryAll, SIZE } from '../../test/render-utils';
import { toDonutModel } from './model';
import { renderDonutChart } from './render';

const model = toDonutModel(trafficSources);
let host = createChartHost();

afterEach(() => {
  host.dispose();
  host = createChartHost();
});

const draw = () =>
  renderDonutChart(host.svg, model, {
    size: SIZE,
    valueUnit: 'share points',
    color: () => '#257de0',
    tooltip: host.tooltip,
  });

describe('renderDonutChart', () => {
  it('draws one focusable segment per category', () => {
    draw();
    const segments = queryAll(host.svg, 'g.segments path');
    expect(segments).toHaveLength(7);
    segments.forEach((segment) => {
      expect(segment.getAttribute('tabindex')).toBe('0');
    });
  });

  it('labels only segments wide enough to hold a label', () => {
    draw();
    // Display (4%) is too narrow; the other six segments are labelled.
    expect(queryAll(host.svg, 'g.segment-labels text').map((t) => t.textContent)).toEqual([
      '31%',
      '24%',
      '16%',
      '11%',
      '8%',
      '6%',
    ]);
  });

  it('shows the total in the centre', () => {
    draw();
    expect(host.svg.querySelector('g.center-label text')?.textContent).toBe('100');
  });

  it('reports category, value and percentage on focus', () => {
    draw();
    const segment = host.svg.querySelector('g.segments path');
    if (!segment) throw new Error('segment missing');
    fireEvent.focus(segment);
    expect(host.tooltip.show).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Direct',
        rows: [
          { label: 'Value', value: '31 share points' },
          { label: 'Share', value: '31%' },
        ],
      }),
    );
  });

  it('does not duplicate segments when redrawn', () => {
    draw()();
    draw();
    expect(queryAll(host.svg, 'g.segments path')).toHaveLength(7);
    expect(queryAll(host.svg, 'g.donut')).toHaveLength(1);
  });
});
