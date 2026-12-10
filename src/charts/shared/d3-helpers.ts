import { axisLeft } from 'd3-axis';
import type { ScaleLinear } from 'd3-scale';
import { select, type BaseType, type Selection } from 'd3-selection';
// Side-effect import: adds .transition() and .interrupt() to d3 selections.
import 'd3-transition';
import type { Dimensions } from './dimensions';
import { AXIS_CLASS, AXIS_TITLE_CLASS, GRID_CLASS } from './theme';

/** A selection of one `<g>` layer, with any parent types. */
export type Layer = Selection<SVGGElement, string, BaseType, unknown>;

/**
 * Selects the direct child `<g class="name">`, creating it on the first draw. Redraws reuse
 * the same group, so resizing never duplicates layers. Call in paint order on the first draw.
 */
export function layer<P extends BaseType, D, PE extends BaseType, PD>(
  parent: Selection<P, D, PE, PD>,
  name: string,
  className?: string,
): Selection<SVGGElement, string, P, D> {
  return parent
    .selectAll<SVGGElement, string>(`:scope > g.${name}`)
    .data([name])
    .join('g')
    .attr('class', className ? `${name} ${className}` : name);
}

/** Sizes the SVG to the measured container and returns the plot group translated by the margins. */
export function prepareSvg(svgElement: SVGSVGElement, dimensions: Dimensions) {
  const { width, height, margin } = dimensions;
  const svg = select(svgElement)
    .attr('width', width)
    .attr('height', height)
    .attr('viewBox', `0 0 ${String(width)} ${String(height)}`);
  const plot = layer(svg, 'plot').attr(
    'transform',
    `translate(${String(margin.left)},${String(margin.top)})`,
  );
  return { svg, plot };
}

/** Horizontal gridlines behind the data, one per y tick. */
export function drawGridlines(
  plot: Layer,
  y: ScaleLinear<number, number>,
  innerWidth: number,
  ticks = 5,
): void {
  layer(plot, 'grid', GRID_CLASS)
    .attr('aria-hidden', 'true')
    .call(
      axisLeft(y)
        .ticks(ticks)
        .tickSize(-innerWidth)
        .tickFormat(() => ''),
    )
    .call((g) => g.select('.domain').remove());
}

/** Left value axis without the domain line (the gridlines already mark the scale). */
export function drawValueAxis(
  plot: Layer,
  y: ScaleLinear<number, number>,
  formatTick: (value: number) => string,
  ticks = 5,
): void {
  layer(plot, 'y-axis', AXIS_CLASS)
    .attr('aria-hidden', 'true')
    .call(
      axisLeft(y)
        .ticks(ticks)
        .tickFormat((d) => formatTick(d.valueOf())),
    )
    .call((g) => g.select('.domain').remove());
}

interface AxisTitle {
  readonly key: 'x' | 'y';
  readonly text: string;
  readonly transform: string;
}

/** The x-axis title below the plot and the rotated y-axis title on the left. */
export function drawAxisTitles(
  plot: Layer,
  { innerWidth, innerHeight, margin }: Dimensions,
  xTitle: string,
  yTitle: string,
): void {
  const titles: AxisTitle[] = [
    {
      key: 'x',
      text: xTitle,
      transform: `translate(${String(innerWidth / 2)},${String(innerHeight + margin.bottom - 10)})`,
    },
    {
      key: 'y',
      text: yTitle,
      transform: `translate(${String(14 - margin.left)},${String(innerHeight / 2)}) rotate(-90)`,
    },
  ];
  layer(plot, 'axis-titles')
    .attr('aria-hidden', 'true')
    .selectAll<SVGTextElement, AxisTitle>('text')
    .data(titles, (d) => d.key)
    .join('text')
    .attr('class', AXIS_TITLE_CLASS)
    .attr('text-anchor', 'middle')
    .attr('dominant-baseline', 'middle')
    .attr('transform', (d) => d.transform)
    .text((d) => d.text);
}

/** Stops running transitions and removes every `.chart`-namespaced listener inside the SVG. */
export function cleanupChart(svgElement: SVGSVGElement): void {
  const descendants = select(svgElement).selectAll<BaseType, unknown>('*');
  descendants.interrupt();
  descendants.on('.chart', null);
}

/** `translate(x,y)` attribute value. */
export const translate = (x: number, y: number): string => `translate(${String(x)},${String(y)})`;
