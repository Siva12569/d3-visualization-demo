import { select } from 'd3-selection';
import { arc, pie, type PieArcDatum } from 'd3-shape';
import { cleanupChart, layer, prepareSvg, translate } from '../shared/d3-helpers';
import { getDimensions, type Size } from '../shared/dimensions';
import { formatInteger, formatPercent } from '../shared/format';
import { CHART_COLORS, TRANSITION_MS } from '../shared/theme';
import type { Cleanup, TooltipHandlers } from '../shared/types';
import { labelInk, MIN_LABEL_ANGLE, type DonutDatum, type DonutModel } from './model';

export interface DonutChartRenderOptions {
  readonly size: Size;
  /** Unit name for values, e.g. "share points". */
  readonly valueUnit: string;
  readonly color: (category: string) => string;
  readonly tooltip: TooltipHandlers;
}

type Slice = PieArcDatum<DonutDatum>;

interface CenterLabel {
  readonly key: string;
  readonly text: string;
  readonly className: string;
  readonly dy: string;
}

const HOVER_GROWTH = 6;
const INNER_RADIUS_RATIO = 0.6;
/** The centre total is shown only when the hole is large enough to hold it. */
const MIN_INNER_RADIUS_FOR_TOTAL = 40;

/** Draws (or updates) the donut chart inside `svgElement`. Returns the cleanup for this draw. */
export function renderDonutChart(
  svgElement: SVGSVGElement,
  { items, total }: DonutModel,
  { size, valueUnit, color, tooltip }: DonutChartRenderOptions,
): Cleanup {
  const dims = getDimensions(size, { top: 12, right: 12, bottom: 12, left: 12 });
  const { innerWidth, innerHeight, margin } = dims;
  const { plot } = prepareSvg(svgElement, dims);

  const outerRadius = Math.max(0, Math.min(innerWidth, innerHeight) / 2 - HOVER_GROWTH);
  const innerRadius = outerRadius * INNER_RADIUS_RATIO;
  const centerX = innerWidth / 2;
  const centerY = innerHeight / 2;

  const slices = pie<DonutDatum>()
    .value((d) => d.value)
    .sort(null)([...items]);

  const restingArc = arc<Slice>().innerRadius(innerRadius).outerRadius(outerRadius).cornerRadius(3);
  const activeArc = arc<Slice>()
    .innerRadius(innerRadius)
    .outerRadius(outerRadius + HOVER_GROWTH)
    .cornerRadius(3);
  const labelRadius = (innerRadius + outerRadius) / 2;
  const labelArc = arc<Slice>().innerRadius(labelRadius).outerRadius(labelRadius);

  const center = layer(plot, 'donut').attr('transform', translate(centerX, centerY));
  ['segments', 'segment-labels', 'center-label'].forEach((name) => layer(center, name));

  const segments = layer(center, 'segments')
    .selectAll<SVGPathElement, Slice>('path')
    .data(slices, (d) => d.data.category)
    .join('path')
    .attr('class', 'cursor-pointer outline-none')
    .attr('fill', (d) => color(d.data.category))
    // A surface-coloured stroke separates neighbouring segments.
    .attr('stroke', CHART_COLORS.surface)
    .attr('stroke-width', 2)
    .attr('opacity', 1)
    .attr('d', restingArc)
    .attr('tabindex', 0)
    .attr('role', 'img')
    .attr(
      'aria-label',
      (d) =>
        `${d.data.category}: ${formatInteger(d.data.value)} ${valueUnit}, ${formatPercent(d.data.share)} of total`,
    );

  layer(center, 'segment-labels')
    .attr('pointer-events', 'none')
    .attr('aria-hidden', 'true')
    .selectAll<SVGTextElement, Slice>('text')
    .data(
      slices.filter((d) => d.endAngle - d.startAngle >= MIN_LABEL_ANGLE),
      (d) => d.data.category,
    )
    .join('text')
    .attr('class', 'text-xs font-semibold tabular-nums')
    .attr('text-anchor', 'middle')
    .attr('dominant-baseline', 'central')
    .attr('fill', (d) => labelInk(color(d.data.category)))
    .attr('transform', (d) => {
      const [lx, ly] = labelArc.centroid(d);
      return translate(lx, ly);
    })
    .text((d) => formatPercent(d.data.share));

  const centerLabels: CenterLabel[] = [
    {
      key: 'total',
      text: formatInteger(total),
      className: 'fill-slate-900 text-2xl font-semibold',
      dy: '-0.35em',
    },
    {
      key: 'caption',
      text: `total ${valueUnit}`,
      className: 'fill-slate-500 text-xs',
      dy: '1.4em',
    },
  ];
  layer(center, 'center-label')
    .attr('pointer-events', 'none')
    .attr('aria-hidden', 'true')
    .selectAll<SVGTextElement, CenterLabel>('text')
    .data(innerRadius > MIN_INNER_RADIUS_FOR_TOTAL ? centerLabels : [], (d) => d.key)
    .join('text')
    .attr('class', (d) => d.className)
    .attr('text-anchor', 'middle')
    .attr('dy', (d) => d.dy)
    .text((d) => d.text);

  function activate(this: SVGPathElement, _event: Event, d: Slice) {
    // No .raise(): reordering the DOM would break the keyboard tab order.
    select<SVGPathElement, Slice>(this)
      .transition('hover')
      .duration(TRANSITION_MS.hover)
      .attr('d', activeArc);
    segments.filter((s) => s !== d).attr('opacity', 0.55);
    const [cx, cy] = activeArc.centroid(d);
    tooltip.show({
      x: margin.left + centerX + cx,
      y: margin.top + centerY + cy,
      title: d.data.category,
      rows: [
        { label: 'Value', value: `${formatInteger(d.data.value)} ${valueUnit}` },
        { label: 'Share', value: formatPercent(d.data.share) },
      ],
      color: color(d.data.category),
    });
  }
  function deactivate(this: SVGPathElement) {
    select<SVGPathElement, Slice>(this)
      .transition('hover')
      .duration(TRANSITION_MS.hover)
      .attr('d', restingArc);
    segments.attr('opacity', 1);
    tooltip.hide();
  }

  segments
    .on('pointerenter.chart', activate)
    .on('focus.chart', activate)
    .on('pointerleave.chart', deactivate)
    .on('blur.chart', deactivate);

  return () => {
    cleanupChart(svgElement);
    // Restore the resting state in case a hover transition was interrupted mid-way.
    segments.attr('d', restingArc).attr('opacity', 1);
    tooltip.hide();
  };
}
