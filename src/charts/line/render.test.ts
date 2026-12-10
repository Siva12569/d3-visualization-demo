import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { monthlyRevenue } from '../../data';
import { createChartHost, queryAll, SIZE } from '../../test/render-utils';
import { toTimeSeries } from './model';
import { renderLineChart } from './render';

const points = toTimeSeries(monthlyRevenue);
let host = createChartHost();

afterEach(() => {
  host.dispose();
  host = createChartHost();
});

const draw = (width: number = SIZE.width) =>
  renderLineChart(host.svg, points, {
    size: { width, height: SIZE.height },
    xTitle: 'Month',
    yTitle: 'Revenue',
    tooltip: host.tooltip,
  });

describe('renderLineChart', () => {
  it('draws one line and a focusable marker per month', () => {
    draw();
    expect(queryAll(host.svg, 'g.series path')).toHaveLength(1);
    expect(queryAll(host.svg, 'g.markers circle[tabindex="0"]')).toHaveLength(12);
    expect(host.svg.querySelector('g.series path')?.getAttribute('d')).not.toContain('NaN');
  });

  it('applies the margin convention to the plot group', () => {
    draw();
    expect(host.svg.querySelector('g.plot')?.getAttribute('transform')).toBe('translate(64,16)');
  });

  it('does not duplicate elements when redrawn at a new size', () => {
    draw()();
    draw(400);
    expect(queryAll(host.svg, 'g.plot')).toHaveLength(1);
    expect(queryAll(host.svg, 'g.series path')).toHaveLength(1);
    expect(queryAll(host.svg, 'g.markers circle')).toHaveLength(12);
    expect(queryAll(host.svg, 'g.axis-titles text')).toHaveLength(2);
  });

  it('shows the date and revenue on focus and hides on blur', () => {
    draw();
    const first = host.svg.querySelector('g.markers circle');
    expect(first).not.toBeNull();
    if (!first) return;
    fireEvent.focus(first);
    expect(host.tooltip.show).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'January 2025',
        rows: [{ label: 'Revenue', value: '$42K' }],
      }),
    );
    expect(host.svg.querySelector('g.focus')?.getAttribute('display')).toBeNull();
    fireEvent.blur(first);
    expect(host.tooltip.hide).toHaveBeenCalled();
    expect(host.svg.querySelector('g.focus')?.getAttribute('display')).toBe('none');
  });

  it('exposes an accessible name for each marker', () => {
    draw();
    expect(host.svg.querySelector('g.markers circle')?.getAttribute('aria-label')).toBe(
      'January 2025: revenue $42K',
    );
  });

  it('removes listeners on cleanup', () => {
    const cleanup = draw();
    cleanup();
    host.tooltip.show.mockClear();
    const first = host.svg.querySelector('g.markers circle');
    if (first) fireEvent.focus(first);
    expect(host.tooltip.show).not.toHaveBeenCalled();
  });
});
