import { axisBottom } from 'd3-axis';
import { scaleLinear, scaleUtc } from 'd3-scale';
import { pointer } from 'd3-selection';
import { line } from 'd3-shape';
import {
  cleanupChart,
  drawAxisTitles,
  drawGridlines,
  drawValueAxis,
  layer,
  prepareSvg,
} from '../shared/d3-helpers';
import { getDimensions, type Size } from '../shared/dimensions';
import { formatMonthShort, formatMonthYear, formatUsdThousands } from '../shared/format';
import { AXIS_CLASS, CHART_COLORS } from '../shared/theme';
import type { Cleanup, TooltipHandlers } from '../shared/types';
import { dateExtent, nearestPoint, tickDates, valueCeiling, type TimePoint } from './model';

export interface LineChartRenderOptions {
  readonly size: Size;
  readonly xTitle: string;
  readonly yTitle: string;
  readonly tooltip: TooltipHandlers;
}

const COMPACT_WIDTH = 520;

/** Draws (or updates) the line chart inside `svgElement`. Returns the cleanup for this draw. */
export function renderLineChart(
  svgElement: SVGSVGElement,
  points: readonly TimePoint[],
  { size, xTitle, yTitle, tooltip }: LineChartRenderOptions,
): Cleanup {
  const domain = dateExtent(points);
  const compact = size.width < COMPACT_WIDTH;
  const dims = getDimensions(size, { top: 16, right: compact ? 16 : 28, bottom: 52, left: 64 });
  const { innerWidth, innerHeight, margin } = dims;
  const { plot } = prepareSvg(svgElement, dims);

  // Create layers in paint order on the first draw; later draws reuse them.
  ['grid', 'x-axis', 'y-axis', 'axis-titles', 'series', 'markers', 'focus', 'overlay'].forEach(
    (name) => layer(plot, name),
  );

  const x = scaleUtc()
    .domain(domain ?? [new Date(0), new Date(0)])
    .range([0, innerWidth]);
  const y = scaleLinear()
    .domain([0, valueCeiling(points)])
    .nice()
    .range([innerHeight, 0]);

  drawGridlines(plot, y, innerWidth);
  drawValueAxis(plot, y, formatUsdThousands);
  layer(plot, 'x-axis', AXIS_CLASS)
    .attr('aria-hidden', 'true')
    .attr('transform', `translate(0,${String(innerHeight)})`)
    .call(
      axisBottom(x)
        .tickValues(tickDates(points, compact))
        .tickFormat((d) => formatMonthShort(d instanceof Date ? d : new Date(d.valueOf())))
        .tickSizeOuter(0),
    );
  drawAxisTitles(plot, dims, xTitle, yTitle);

  const lineGenerator = line<TimePoint>()
    .x((d) => x(d.date))
    .y((d) => y(d.value));

  layer(plot, 'series')
    .attr('aria-hidden', 'true')
    .selectAll<SVGPathElement, readonly TimePoint[]>('path')
    .data(points.length > 0 ? [points] : [])
    .join('path')
    .attr('fill', 'none')
    .attr('stroke', CHART_COLORS.accent)
    .attr('stroke-width', 2)
    .attr('stroke-linejoin', 'round')
    .attr('stroke-linecap', 'round')
    .attr('d', (d) => lineGenerator([...d]));

  // Highlight layer: a vertical guide and an enlarged active marker, hidden until hover/focus.
  const focusLayer = layer(plot, 'focus')
    .attr('pointer-events', 'none')
    .attr('aria-hidden', 'true');
  const guide = focusLayer
    .selectAll<SVGLineElement, string>('line')
    .data(['guide'])
    .join('line')
    .attr('class', 'stroke-slate-400')
    .attr('stroke-dasharray', '3 3')
    .attr('y1', 0)
    .attr('y2', innerHeight);
  const activeDot = focusLayer
    .selectAll<SVGCircleElement, string>('circle')
    .data(['active'])
    .join('circle')
    .attr('r', 6)
    .attr('fill', CHART_COLORS.accent)
    .attr('stroke', CHART_COLORS.surface)
    .attr('stroke-width', 2);

  const activate = (point: TimePoint) => {
    const cx = x(point.date);
    const cy = y(point.value);
    focusLayer.attr('display', null);
    guide.attr('x1', cx).attr('x2', cx);
    activeDot.attr('cx', cx).attr('cy', cy);
    tooltip.show({
      x: margin.left + cx,
      y: margin.top + cy,
      title: formatMonthYear(point.date),
      rows: [{ label: 'Revenue', value: formatUsdThousands(point.value) }],
      color: CHART_COLORS.accent,
    });
  };
  const deactivate = () => {
    focusLayer.attr('display', 'none');
    tooltip.hide();
  };
  focusLayer.attr('display', 'none');

  // Pointer: a transparent overlay snaps to the nearest month (a larger target than the markers).
  layer(plot, 'overlay')
    .selectAll<SVGRectElement, string>('rect')
    .data(['overlay'])
    .join('rect')
    .attr('width', innerWidth)
    .attr('height', innerHeight)
    .attr('fill', 'transparent')
    .on('pointermove.chart', (event: PointerEvent) => {
      const [pointerX] = pointer(event);
      const nearest = nearestPoint(points, x.invert(pointerX));
      if (nearest) activate(nearest);
    })
    .on('pointerleave.chart', deactivate);

  // Keyboard: every marker is focusable and announces its value. Pointer events pass
  // through to the overlay, so hovering a marker does not end the hover.
  layer(plot, 'markers')
    .attr('pointer-events', 'none')
    .selectAll<SVGCircleElement, TimePoint>('circle')
    .data(points, (d) => d.key)
    .join('circle')
    .attr('cx', (d) => x(d.date))
    .attr('cy', (d) => y(d.value))
    .attr('r', 4)
    .attr('fill', CHART_COLORS.accent)
    .attr('stroke', CHART_COLORS.surface)
    .attr('stroke-width', 2)
    .attr('class', 'outline-none')
    .attr('tabindex', 0)
    .attr('role', 'img')
    .attr('aria-label', (d) => `${formatMonthYear(d.date)}: revenue ${formatUsdThousands(d.value)}`)
    .on('focus.chart', (_event: FocusEvent, d) => {
      activate(d);
    })
    .on('blur.chart', deactivate);

  return () => {
    cleanupChart(svgElement);
    tooltip.hide();
  };
}
