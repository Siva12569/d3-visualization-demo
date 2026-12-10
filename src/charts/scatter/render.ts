import { axisBottom } from 'd3-axis';
import { scaleLinear } from 'd3-scale';
import { select } from 'd3-selection';
import { symbol, type SymbolType } from 'd3-shape';
import type { CampaignRecord } from '../../types/chart-data';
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
import { formatUsdThousands } from '../shared/format';
import { AXIS_CLASS, CHART_COLORS, TRANSITION_MS } from '../shared/theme';
import type { Cleanup, TooltipHandlers } from '../shared/types';
import { axisCeiling } from './model';

export interface ScatterPlotRenderOptions {
  readonly size: Size;
  readonly xTitle: string;
  readonly yTitle: string;
  readonly color: (channel: string) => string;
  readonly shape: (channel: string) => SymbolType;
  readonly tooltip: TooltipHandlers;
}

const COMPACT_WIDTH = 480;
const MARK_AREA = 90;
const HIT_RADIUS = 12;
const ACTIVE_SCALE = 1.5;
const DIMMED_OPACITY = 0.45;

/** Draws (or updates) the scatter plot inside `svgElement`. Returns the cleanup for this draw. */
export function renderScatterPlot(
  svgElement: SVGSVGElement,
  data: readonly CampaignRecord[],
  { size, xTitle, yTitle, color, shape, tooltip }: ScatterPlotRenderOptions,
): Cleanup {
  const compact = size.width < COMPACT_WIDTH;
  const dims = getDimensions(size, { top: 16, right: compact ? 16 : 24, bottom: 52, left: 64 });
  const { innerWidth, innerHeight, margin } = dims;
  const { plot } = prepareSvg(svgElement, dims);
  ['grid', 'x-axis', 'y-axis', 'axis-titles', 'points'].forEach((name) => layer(plot, name));

  // Both axes start at zero for an honest comparison of spend and revenue.
  const x = scaleLinear()
    .domain([0, axisCeiling(data, (d) => d.adSpend)])
    .nice()
    .range([0, innerWidth]);
  const y = scaleLinear()
    .domain([0, axisCeiling(data, (d) => d.revenue)])
    .nice()
    .range([innerHeight, 0]);

  drawGridlines(plot, y, innerWidth);
  drawValueAxis(plot, y, formatUsdThousands);
  layer(plot, 'x-axis', AXIS_CLASS)
    .attr('aria-hidden', 'true')
    .attr('transform', translate(0, innerHeight))
    .call(
      axisBottom(x)
        .ticks(compact ? 4 : 7)
        .tickFormat((d) => formatUsdThousands(d.valueOf()))
        .tickSizeOuter(0),
    );
  drawAxisTitles(plot, dims, xTitle, yTitle);

  const points = layer(plot, 'points')
    .selectAll<SVGGElement, CampaignRecord>('g.point')
    .data(data, (d) => d.id)
    .join((enter) => {
      const g = enter.append('g').attr('class', 'point cursor-pointer outline-none');
      // Invisible hit target, larger than the visible mark.
      g.append('circle')
        .attr('class', 'hit-area')
        .attr('r', HIT_RADIUS)
        .attr('fill', 'transparent');
      g.append('path').attr('class', 'mark');
      return g;
    })
    .attr('opacity', 1)
    .attr('transform', (d) => translate(x(d.adSpend), y(d.revenue)))
    .attr('tabindex', 0)
    .attr('role', 'img')
    .attr(
      'aria-label',
      (d) =>
        `Campaign ${d.id}, ${d.channel}: ad spend ${formatUsdThousands(d.adSpend)}, revenue ${formatUsdThousands(d.revenue)}`,
    );

  points
    .select<SVGPathElement>('path.mark')
    .attr('transform', null)
    .attr('d', (d) => symbol(shape(d.channel), MARK_AREA)())
    .attr('fill', (d) => color(d.channel))
    // A surface ring keeps overlapping marks separable.
    .attr('stroke', CHART_COLORS.surface)
    .attr('stroke-width', 1.5);

  function activate(this: SVGGElement, _event: Event, d: CampaignRecord) {
    select(this)
      .select('path.mark')
      .transition('hover')
      .duration(TRANSITION_MS.hover)
      .attr('transform', `scale(${String(ACTIVE_SCALE)})`);
    points.filter((p) => p !== d).attr('opacity', DIMMED_OPACITY);
    tooltip.show({
      x: margin.left + x(d.adSpend),
      y: margin.top + y(d.revenue),
      title: `Campaign ${d.id}`,
      rows: [
        { label: 'Ad spend', value: formatUsdThousands(d.adSpend) },
        { label: 'Revenue', value: formatUsdThousands(d.revenue) },
        { label: 'Channel', value: d.channel },
      ],
      color: color(d.channel),
    });
  }
  function deactivate(this: SVGGElement) {
    select(this)
      .select('path.mark')
      .transition('hover')
      .duration(TRANSITION_MS.hover)
      .attr('transform', null);
    points.attr('opacity', 1);
    tooltip.hide();
  }

  points
    .on('pointerenter.chart', activate)
    .on('focus.chart', activate)
    .on('pointerleave.chart', deactivate)
    .on('blur.chart', deactivate);

  return () => {
    cleanupChart(svgElement);
    points.attr('opacity', 1).select('path.mark').attr('transform', null);
    tooltip.hide();
  };
}
