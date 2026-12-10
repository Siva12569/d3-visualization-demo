import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { salesByCategory } from '../../data';
import { createChartHost, queryAll, SIZE } from '../../test/render-utils';
import { renderBarChart, type BarAnimationState } from './render';

let host = createChartHost();

afterEach(() => {
  host.dispose();
  host = createChartHost();
});

const draw = (animation: BarAnimationState, width: number = SIZE.width) =>
  renderBarChart(host.svg, salesByCategory, {
    size: { width, height: SIZE.height },
    xTitle: 'Category',
    yTitle: 'Units',
    tooltip: host.tooltip,
    animation,
    reducedMotion: true,
  });

describe('renderBarChart', () => {
  it('draws one keyed group with a mark and value label per category', () => {
    draw({ enterEndsAt: null });
    const bars = queryAll(host.svg, 'g.bar');
    expect(bars).toHaveLength(12);
    expect(queryAll(host.svg, 'g.bar path.mark')).toHaveLength(12);
    expect(queryAll(host.svg, 'g.bar text.value').map((t) => t.textContent)).toEqual(
      salesByCategory.map((d) => String(d.sales)),
    );
  });

  it('records the entrance only once', () => {
    const animation: BarAnimationState = { enterEndsAt: null };
    draw(animation)();
    const first = animation.enterEndsAt;
    expect(first).not.toBeNull();
    draw(animation);
    expect(animation.enterEndsAt).toBe(first);
  });

  it('does not duplicate elements across resizes', () => {
    const animation: BarAnimationState = { enterEndsAt: null };
    draw(animation)();
    draw(animation, 360)();
    draw(animation, 1000);
    expect(queryAll(host.svg, 'g.bar')).toHaveLength(12);
    expect(queryAll(host.svg, 'g.x-axis')).toHaveLength(1);
    expect(queryAll(host.svg, 'g.bars')).toHaveLength(1);
  });

  it('rotates category labels on narrow charts and restores them on wide ones', () => {
    const animation: BarAnimationState = { enterEndsAt: null };
    draw(animation, 360)();
    const tick = () => host.svg.querySelector('g.x-axis .tick text');
    expect(tick()?.getAttribute('transform')).toBe('rotate(-40)');
    draw(animation, 1400);
    expect(tick()?.getAttribute('transform')).toBeNull();
  });

  it('highlights the focused bar and reports its category and value', () => {
    draw({ enterEndsAt: null });
    const bar = host.svg.querySelector('g.bar');
    expect(bar).not.toBeNull();
    if (!bar) return;
    fireEvent.focus(bar);
    expect(host.tooltip.show).toHaveBeenCalledWith(
      expect.objectContaining({
        title: 'Electronics',
        rows: [{ label: 'Units sold', value: '128' }],
      }),
    );
    expect(bar.querySelector('path.mark')?.getAttribute('fill')).toBe('#1757ac');
    fireEvent.blur(bar);
    expect(bar.querySelector('path.mark')?.getAttribute('fill')).toBe('#257de0');
    expect(host.tooltip.hide).toHaveBeenCalled();
  });

  it('makes every bar keyboard focusable with an accessible name', () => {
    draw({ enterEndsAt: null });
    const bar = host.svg.querySelector('g.bar');
    expect(bar?.getAttribute('tabindex')).toBe('0');
    expect(bar?.getAttribute('aria-label')).toBe('Electronics: 128 units sold');
  });
});
