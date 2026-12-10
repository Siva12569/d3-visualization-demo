import { hierarchy, tree, type HierarchyPointNode } from 'd3-hierarchy';
import type { OrgNode } from '../../types/chart-data';

/** Input node annotated with a stable, path-based id used for joins and collapse state. */
export interface TreeDatum {
  readonly id: string;
  readonly name: string;
  readonly children?: readonly TreeDatum[];
}

export type PointNode = HierarchyPointNode<TreeDatum>;

function annotate(node: OrgNode, id: string): TreeDatum {
  const nameCounts = new Map<string, number>();
  const children = node.children?.map((child) => {
    const count = (nameCounts.get(child.name) ?? 0) + 1;
    nameCounts.set(child.name, count);
    const suffix = count === 1 ? '' : `#${String(count)}`;
    return annotate(child, `${id}/${child.name}${suffix}`);
  });
  return children && children.length > 0
    ? { id, name: node.name, children }
    : { id, name: node.name };
}

/**
 * Annotates every node with a path id (e.g. "Company/Product/Web app"). Repeated sibling
 * names get a numeric suffix ("…/Team#2") so ids stay unique and joins never merge nodes.
 */
export function withIds(root: OrgNode): TreeDatum {
  return annotate(root, root.name);
}

export function hasChildren(node: TreeDatum): boolean {
  return (node.children?.length ?? 0) > 0;
}

/** Ids of every node with children; `includeRoot` controls whether the root itself is listed. */
export function collectBranchIds(root: TreeDatum, includeRoot = false): string[] {
  const ids: string[] = [];
  const visit = (node: TreeDatum, isRoot: boolean) => {
    if (!hasChildren(node)) return;
    if (!isRoot || includeRoot) ids.push(node.id);
    node.children?.forEach((child) => {
      visit(child, false);
    });
  };
  visit(root, true);
  return ids;
}

/** Returns a new set with `id` added or removed (immutable, for React state). */
export function toggleId(set: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(set);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/**
 * Builds the hierarchy and runs the tidy-tree layout over a `height × width` area. Collapsed
 * nodes keep their data children but expose none to the layout. In the result `x` is the
 * vertical position and `y` the horizontal (depth) position.
 */
export function layoutTree(
  root: TreeDatum,
  collapsed: ReadonlySet<string>,
  width: number,
  height: number,
): PointNode {
  const rootNode = hierarchy<TreeDatum>(root, (d) =>
    collapsed.has(d.id) ? undefined : d.children ? [...d.children] : undefined,
  );
  return tree<TreeDatum>().size([height, width])(rootNode);
}

export interface LabelPlacement {
  readonly anchor: 'start' | 'middle' | 'end';
  readonly x: number;
  readonly y: number;
}

/**
 * Nodes with visible children are labelled on their left (or above them on narrow screens,
 * so labels don't collide with links); leaves and collapsed branches on their right.
 */
export function labelPlacement(node: PointNode, compact: boolean): LabelPlacement {
  if (node.children === undefined) return { anchor: 'start', x: 12, y: 0 };
  return compact ? { anchor: 'middle', x: 0, y: -14 } : { anchor: 'end', x: -12, y: 0 };
}

export function nodeLabel(node: TreeDatum, collapsed: ReadonlySet<string>): string {
  return collapsed.has(node.id)
    ? `${node.name} (+${String(node.children?.length ?? 0)})`
    : node.name;
}

/** Accessible name, e.g. "Engineering, expanded, 3 children". */
export function describeNode(node: TreeDatum, collapsed: ReadonlySet<string>): string {
  const count = node.children?.length ?? 0;
  if (count === 0) return node.name;
  const state = collapsed.has(node.id) ? 'collapsed' : 'expanded';
  return `${node.name}, ${state}, ${String(count)} ${count === 1 ? 'child' : 'children'}`;
}
