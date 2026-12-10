import { describe, expect, it } from 'vitest';
import { companyStructure } from '../../data';
import {
  collectBranchIds,
  describeNode,
  labelPlacement,
  layoutTree,
  nodeLabel,
  toggleId,
  withIds,
} from './model';

const root = withIds(companyStructure);

describe('tree model', () => {
  it('assigns path-based ids', () => {
    expect(root.id).toBe('Company');
    expect(root.children?.[0]?.children?.[1]?.id).toBe('Company/Product/Mobile app');
  });

  it('keeps ids unique when sibling names repeat', () => {
    const tree = withIds({ name: 'Root', children: [{ name: 'Team' }, { name: 'Team' }] });
    expect(tree.children?.map((c) => c.id)).toEqual(['Root/Team', 'Root/Team#2']);
  });

  it('collects branch ids, excluding the root by default', () => {
    expect(collectBranchIds(root)).toEqual([
      'Company/Product',
      'Company/Engineering',
      'Company/Operations',
    ]);
    expect(collectBranchIds(root, true)).toHaveLength(4);
  });

  it('toggles ids immutably', () => {
    const empty = new Set<string>();
    const added = toggleId(empty, 'x');
    expect(empty.size).toBe(0);
    expect(added.has('x')).toBe(true);
    expect(toggleId(added, 'x').has('x')).toBe(false);
  });

  it('lays out all 13 nodes when expanded', () => {
    const laidOut = layoutTree(root, new Set(), 400, 300);
    expect(laidOut.descendants()).toHaveLength(13);
    expect(laidOut.links()).toHaveLength(12);
  });

  it('hides the children of a collapsed branch but keeps the branch', () => {
    const laidOut = layoutTree(root, new Set(['Company/Engineering']), 400, 300);
    const names = laidOut.descendants().map((n) => n.data.name);
    expect(names).toHaveLength(10);
    expect(names).toContain('Engineering');
    expect(names).not.toContain('Backend');
  });

  it('places nodes within the layout area, depth on the horizontal axis', () => {
    const laidOut = layoutTree(root, new Set(), 400, 300);
    for (const node of laidOut.descendants()) {
      expect(node.y).toBe((node.depth * 400) / 2);
      expect(node.x).toBeGreaterThanOrEqual(0);
      expect(node.x).toBeLessThanOrEqual(300);
    }
  });

  it('labels and describes collapsed nodes', () => {
    const product = root.children?.[0];
    expect(product).toBeDefined();
    if (!product) return;
    const collapsed = new Set([product.id]);
    expect(nodeLabel(product, collapsed)).toBe('Product (+3)');
    expect(describeNode(product, collapsed)).toBe('Product, collapsed, 3 children');
    expect(describeNode(product, new Set())).toBe('Product, expanded, 3 children');
  });

  it('places labels by visibility of children', () => {
    const laidOut = layoutTree(root, new Set(), 400, 300);
    const leaf = laidOut.leaves()[0];
    expect(leaf && labelPlacement(leaf, false).anchor).toBe('start');
    expect(labelPlacement(laidOut, false).anchor).toBe('end');
    expect(labelPlacement(laidOut, true).anchor).toBe('middle');
  });
});
