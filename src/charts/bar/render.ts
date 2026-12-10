import { axisBottom } from 'd3-axis';
import { scaleBand, scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';
import type { SalesRecord } from '../../types/chart-data';
import { prefersReducedMotion } from '../shared/a11y';
import {
  cleanupChart,
  drawAxisTitles,
  drawGridlines,
  drawValueAxis,
  layer,
  prepareSvg,
  translate,
} from '../shared/d3-helpers';
import { getDimensions, type Size } from '../shared/dimensions';
import { formatInteger } from '../shared/format';
import { AXIS_CLASS, CHART_COLORS, TRANSITION_MS } from '../shared/theme';
import type { Cleanup, TooltipHandlers } from '../shared/types';
import { roundedTopBarPath, salesCeiling, shouldRotateLabels } from './model';

/** Entrance-animation bookkeeping that must survive redraws; owned by the component. */
export interface BarAnimationState {
  /** `performance.now()` timestamp when the entrance finishes; `null` before the first draw. */
  enterEndsAt: number | null;
}

export interface BarChartRenderOptions {
  readonly size: Size;
  readonly xTitle: string;
  readonly yTitle: string;
  readonly tooltip: TooltipHandlers;
  readonly animation: BarAnimationState;
  readonly reducedMotion?: boolean;
}

const CORNER_RADIUS = 4;
const LABEL_OFFSET = 6;

/** Draws (or updates) the bar chart inside `svgElement`. Returns the cleanup for this draw. */
export function renderBarChart(
  svgElement: SVGSVGElement,
  data: readonly SalesRecord[],
  {
    size,
    xTitle,
    yTitle,
    tooltip,
    animation,
    reducedMotion = prefersReducedMotion(),
  }: BarChartRenderOptions,
): Cleanup {
  const rotateLabels = shouldRotateLabels(size.width, data.length);
  const dims = getDimensions(size, {
    top: 24,
    right: 12,
    bottom: rotateLabels ? 92 : 56,
    left: 60,
  });
  const { innerWidth, innerHeight, margin } = dims;
  const { plot } = prepareSvg(svgElement, dims);

  ['grid', 'x-axis', 'y-axis', 'axis-titles', 'bars'].forEach((name) => layer(plot, name));

  const x = scaleBand()
    .domain(data.map((d) => d.category))
    .range([0, innerWidth])
    .paddingInner(0.25)
    .paddingOuter(0.15);
  const y = scaleLinear()
    .domain([0, salesCeiling(data)])
    .nice()
    .range([innerHeight, 0]);
  const barWidth = x.bandwidth();

  drawGridlines(plot, y, innerWidth);
  drawValueAxis(plot, y, formatInteger);
  layer(plot, 'x-axis', AXIS_CLASS)
    .attr('aria-hidden', 'true')
    .attr('transform', translate(0, innerHeight))
    .call(axisBottom(x).tickSizeOuter(0))
    .call((g) =>
      g
        .selectAll<SVGTextElement, string>('text')
        // Set both states explicitly: tick labels are reused when crossing the breakpoint.
        .attr('text-anchor', rotateLabels ? 'end' : 'middle')
        .attr('transform', rotateLabels ? 'rotate(-40)' : null)
        .attr('dx', rotateLabels ? '-0.5em' : null)
        .attr('dy', rotateLabels ? '0.4em' : '0.71em'),
    );
  drawAxisTitles(plot, dims, xTitle, yTitle);

  const groups = layer(plot, 'bars')
    .selectAll<SVGGElement, SalesRecord>('g.bar')
    .data(data, (d) => d.category)
    .join((enter) => {
      const g = enter.append('g').attr('class', 'bar cursor-pointer outline-none');
      g.append('rect').attr('class', 'hit-area').attr('fill', 'transparent');
      g.append('path').attr('class', 'mark');
      g.append('text').attr('class', 'value').attr('aria-hidden', 'true');
      return g;
    })
    .attr('transform', (d) => translate(x(d.category) ?? 0, 0))
    .attr('tabindex', 0)
    .attr('role', 'img')
    .attr('aria-label', (d) => `${d.category}: ${formatInteger(d.sales)} units sold`);

  // The hit area spans the whole column, so short bars are as easy to target as tall ones.
  groups
    .select<SVGRectElement>('rect.hit-area')
    .attr('x', -(x.step() - barWidth) / 2)
    .attr('width', x.step())
    .attr('y', 0)
    .attr('height', innerHeight);

  const marks = groups.select<SVGPathElement>('path.mark').attr('fill', CHART_COLORS.accent);
  const values = groups
    .select<SVGTextElement>('text.value')
    .attr(
      'class',
      `value fill-slate-700 font-medium tabular-nums ${barWidth < 26 ? 'text-[10px]' : 'text-xs'}`,
    )
    .attr('text-anchor', 'middle')
    .attr('x', barWidth / 2)
    .text((d) => formatInteger(d.sales));

  const barPath = (d: SalesRecord) =>
    roundedTopBarPath(barWidth, y(d.sales), innerHeight, CORNER_RADIUS);
  const labelY = (d: SalesRecord) => y(d.sales) - LABEL_OFFSET;
  const now = performance.now();

  if (animation.enterEndsAt === null) {
    // First draw: bars grow from the baseline with a short stagger.
    const duration = reducedMotion ? 0 : TRANSITION_MS.enter;
    const stagger = reducedMotion ? 0 : TRANSITION_MS.enterStagger;
    animation.enterEndsAt = now + duration + stagger * data.length;
    marks
      .attr('d', roundedTopBarPath(barWidth, innerHeight, innerHeight, CORNER_RADIUS))
      .transition('enter')
      .duration(duration)
      .delay((_d, i) => i * stagger)
      .attr('d', barPath);
    values
      .attr('y', innerHeight - LABEL_OFFSET)
      .attr('opacity', 0)
      .transition('enter')
      .duration(duration)
      .delay((_d, i) => i * stagger)
      .attr('y', labelY)
      .attr('opacity', 1);
  } else if (animation.enterEndsAt > now) {
    // Resized mid-entrance (e.g. a scrollbar appeared): finish from where it stopped.
    const remaining = animation.enterEndsAt - now;
    marks.transition('enter').duration(remaining).attr('d', barPath);
    values.transition('enter').duration(remaining).attr('y', labelY).attr('opacity', 1);
  } else {
    // Later redraws (resizes) update in place without motion.
    marks.attr('d', barPath);
    values.attr('y', labelY).attr('opacity', 1);
  }

  const setActive = (group: SVGGElement, active: boolean) => {
    const selection = select(group);
    selection
      .select('path.mark')
      .attr('fill', active ? CHART_COLORS.accentStrong : CHART_COLORS.accent);
    selection.select('text.value').classed('font-medium', !active).classed('font-bold', active);
  };

  function activate(this: SVGGElement, _event: Event, d: SalesRecord) {
    setActive(this, true);
    tooltip.show({
      x: margin.left + (x(d.category) ?? 0) + barWidth / 2,
      y: margin.top + y(d.sales),
      title: d.category,
      rows: [{ label: 'Units sold', value: formatInteger(d.sales) }],
      color: CHART_COLORS.accentStrong,
    });
  }
  function deactivate(this: SVGGElement) {
    setActive(this, false);
    tooltip.hide();
  }

  groups
    .on('pointerenter.chart', activate)
    .on('focus.chart', activate)
    .on('pointerleave.chart', deactivate)
    .on('blur.chart', deactivate);

  return () => {
    cleanupChart(svgElement);
    groups.each(function () {
      setActive(this, false);
    });
    tooltip.hide();
  };
}
