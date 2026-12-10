import type { HierarchyPointLink } from 'd3-hierarchy';
import { linkHorizontal } from 'd3-shape';
import { isActivationKey, prefersReducedMotion } from '../shared/a11y';
import { cleanupChart, layer, prepareSvg, translate } from '../shared/d3-helpers';
import { getDimensions, type Size } from '../shared/dimensions';
import { CHART_COLORS, TRANSITION_MS } from '../shared/theme';
import type { Cleanup } from '../shared/types';
import {
  describeNode,
  hasChildren,
  labelPlacement,
  layoutTree,
  nodeLabel,
  type PointNode,
  type TreeDatum,
} from './model';

type PointLink = HierarchyPointLink<TreeDatum>;

/** A layout position: `x` is vertical and `y` is horizontal (depth) in a left-to-right tree. */
interface Position {
  readonly x: number;
  readonly y: number;
}

/** Layout memory that must survive redraws so expand/collapse can animate; owned by the component. */
export interface TreeRenderMemory {
  positions: ReadonlyMap<string, Position>;
  collapsed: ReadonlySet<string> | null;
}

export interface TidyTreeRenderOptions {
  readonly size: Size;
  readonly collapsed: ReadonlySet<string>;
  readonly onToggle: (id: string) => void;
  readonly memory: TreeRenderMemory;
  readonly reducedMotion?: boolean;
}

interface LinkCoords {
  readonly source: [number, number];
  readonly target: [number, number];
}

const COMPACT_WIDTH = 560;
const linkGenerator = linkHorizontal<LinkCoords, [number, number]>();
const linkBetween = (source: Position, target: Position) =>
  linkGenerator({ source: [source.y, source.x], target: [target.y, target.x] });
const positionTransform = (p: Position) => translate(p.y, p.x);

/** Draws (or updates) the tidy tree inside `svgElement`. Returns the cleanup for this draw. */
export function renderTidyTree(
  svgElement: SVGSVGElement,
  root: TreeDatum,
  {
    size,
    collapsed,
    onToggle,
    memory,
    reducedMotion = prefersReducedMotion(),
  }: TidyTreeRenderOptions,
): Cleanup {
  const compact = size.width < COMPACT_WIDTH;
  const dims = getDimensions(size, {
    top: compact ? 28 : 16,
    right: 96,
    bottom: 16,
    left: compact ? 36 : 92,
  });
  const { innerWidth, innerHeight } = dims;
  const { plot } = prepareSvg(svgElement, dims);
  ['links', 'nodes'].forEach((name) => layer(plot, name));

  const laidOut = layoutTree(root, collapsed, innerWidth, innerHeight);
  const nodes = laidOut.descendants();
  const links = laidOut.links();
  const positions = new Map<string, Position>(nodes.map((n) => [n.data.id, { x: n.x, y: n.y }]));
  const before = memory.positions;

  // Animate only when the user expands or collapses; the first draw and resizes are instant.
  const collapseChanged = memory.collapsed !== null && memory.collapsed !== collapsed;
  const duration = collapseChanged && !reducedMotion ? TRANSITION_MS.layout : 0;

  /** Entering nodes grow out of their parent's previous position. */
  const enterOrigin = (n: PointNode): Position => {
    const parent = n.parent;
    if (!parent) return { x: n.x, y: n.y };
    return before.get(parent.data.id) ?? { x: parent.x, y: parent.y };
  };
  /** Exiting nodes retract into their nearest ancestor that is still visible. */
  const exitTarget = (n: PointNode): Position => {
    for (let ancestor = n.parent; ancestor; ancestor = ancestor.parent) {
      const position = positions.get(ancestor.data.id);
      if (position) return position;
    }
    return { x: innerHeight / 2, y: 0 };
  };

  layer(plot, 'links')
    .attr('aria-hidden', 'true')
    .selectAll<SVGPathElement, PointLink>('path')
    .data(links, (d) => d.target.data.id)
    .join(
      (enter) =>
        enter
          .append('path')
          .attr('fill', 'none')
          .attr('class', 'stroke-slate-400')
          .attr('stroke-width', 1.5)
          .attr('d', (d) => {
            const origin = enterOrigin(d.target);
            return linkBetween(origin, origin);
          }),
      (update) => update,
      (exit) =>
        exit
          .transition('layout')
          .duration(duration)
          .attr('d', (d) => {
            const target = exitTarget(d.target);
            return linkBetween(target, target);
          })
          .remove(),
    )
    .transition('layout')
    .duration(duration)
    .attr('d', (d) => linkBetween(d.source, d.target));

  const nodeGroups = layer(plot, 'nodes')
    .selectAll<SVGGElement, PointNode>('g.node')
    .data(nodes, (d) => d.data.id)
    .join(
      (enter) => {
        const g = enter
          .append('g')
          .attr('opacity', 0)
          .attr('transform', (d) => positionTransform(enterOrigin(d)));
        // Focus ring shown by CSS :focus-visible, so it survives redraws while focused.
        g.append('circle')
          .attr('class', 'focus-ring opacity-0')
          .attr('r', 11)
          .attr('fill', 'none')
          .attr('stroke', CHART_COLORS.accent)
          .attr('stroke-width', 2);
        g.append('circle').attr('class', 'dot');
        g.append('text').attr('class', 'label fill-slate-700 text-xs').attr('aria-hidden', 'true');
        return g;
      },
      (update) => update,
      (exit) =>
        exit
          .attr('tabindex', null)
          .transition('layout')
          .duration(duration)
          .attr('opacity', 0)
          .attr('transform', (d) => positionTransform(exitTarget(d)))
          .remove(),
    );

  nodeGroups
    .attr('class', (d) =>
      hasChildren(d.data)
        ? 'node cursor-pointer outline-none [&:focus-visible>.focus-ring]:opacity-100'
        : 'node',
    )
    .attr('tabindex', (d) => (hasChildren(d.data) ? 0 : null))
    .attr('role', (d) => (hasChildren(d.data) ? 'button' : 'img'))
    .attr('aria-expanded', (d) => (hasChildren(d.data) ? String(!collapsed.has(d.data.id)) : null))
    .attr('aria-label', (d) => describeNode(d.data, collapsed));

  // Hollow = expanded branch, filled = collapsed branch, small grey = leaf.
  nodeGroups
    .select<SVGCircleElement>('circle.dot')
    .attr('r', (d) => (hasChildren(d.data) ? 6 : 4.5))
    .attr('fill', (d) => {
      if (!hasChildren(d.data)) return CHART_COLORS.inkMuted;
      return collapsed.has(d.data.id) ? CHART_COLORS.accent : CHART_COLORS.surface;
    })
    .attr('stroke', (d) => (hasChildren(d.data) ? CHART_COLORS.accent : 'none'))
    .attr('stroke-width', 2);

  nodeGroups
    .select<SVGTextElement>('text.label')
    .attr('text-anchor', (d) => labelPlacement(d, compact).anchor)
    .attr('x', (d) => labelPlacement(d, compact).x)
    .attr('y', (d) => labelPlacement(d, compact).y)
    .attr('dy', '0.32em')
    .classed('font-semibold', (d) => hasChildren(d.data))
    // A surface-coloured halo keeps labels readable where they cross links.
    .attr('paint-order', 'stroke')
    .attr('stroke', CHART_COLORS.surface)
    .attr('stroke-width', 4)
    .attr('stroke-linejoin', 'round')
    .text((d) => nodeLabel(d.data, collapsed));

  nodeGroups
    .transition('layout')
    .duration(duration)
    .attr('opacity', 1)
    .attr('transform', (d) => translate(d.y, d.x));

  nodeGroups
    .on('click.chart', (_event: MouseEvent, d) => {
      if (hasChildren(d.data)) onToggle(d.data.id);
    })
    .on('keydown.chart', (event: KeyboardEvent, d) => {
      if (!hasChildren(d.data) || !isActivationKey(event)) return;
      event.preventDefault();
      onToggle(d.data.id);
    });

  memory.positions = positions;
  memory.collapsed = collapsed;

  return () => {
    cleanupChart(svgElement);
  };
}
