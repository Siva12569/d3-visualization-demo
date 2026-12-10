import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { companyStructure } from '../../data';
import { createChartHost, queryAll, SIZE } from '../../test/render-utils';
import { withIds } from './model';
import { renderTidyTree, type TreeRenderMemory } from './render';

const root = withIds(companyStructure);
let host = createChartHost();

afterEach(() => {
  host.dispose();
  host = createChartHost();
});

const freshMemory = (): TreeRenderMemory => ({ positions: new Map(), collapsed: null });

const draw = (collapsed: ReadonlySet<string>, memory: TreeRenderMemory, onToggle = vi.fn()) =>
  renderTidyTree(host.svg, root, { size: SIZE, collapsed, onToggle, memory, reducedMotion: true });

describe('renderTidyTree', () => {
  it('draws every node and link of the expanded tree', () => {
    draw(new Set(), freshMemory());
    expect(queryAll(host.svg, 'g.node')).toHaveLength(13);
    expect(queryAll(host.svg, 'g.links path')).toHaveLength(12);
  });

  it('exposes branches as expandable buttons', () => {
    draw(new Set(), freshMemory());
    const buttons = queryAll(host.svg, 'g.node[role="button"]');
    expect(buttons).toHaveLength(4);
    buttons.forEach((button) => {
      expect(button.getAttribute('aria-expanded')).toBe('true');
    });
  });

  it('toggles a branch on click and on Enter/Space', () => {
    const onToggle = vi.fn();
    draw(new Set(), freshMemory(), onToggle);
    const engineering = queryAll(host.svg, 'g.node').find((n) =>
      n.getAttribute('aria-label')?.startsWith('Engineering'),
    );
    if (!engineering) throw new Error('Engineering node missing');
    fireEvent.click(engineering);
    fireEvent.keyDown(engineering, { key: 'Enter' });
    fireEvent.keyDown(engineering, { key: ' ' });
    fireEvent.keyDown(engineering, { key: 'a' });
    expect(onToggle).toHaveBeenCalledTimes(3);
    expect(onToggle).toHaveBeenCalledWith('Company/Engineering');
  });

  it('removes a collapsed branch’s children and marks it collapsed', async () => {
    const memory = freshMemory();
    draw(new Set(), memory)();
    draw(new Set(['Company/Engineering']), memory);

    const engineering = queryAll(host.svg, 'g.node').find((n) =>
      n.getAttribute('aria-label')?.startsWith('Engineering'),
    );
    expect(engineering?.getAttribute('aria-expanded')).toBe('false');
    expect(engineering?.querySelector('text')?.textContent).toBe('Engineering (+3)');
    await vi.waitFor(() => {
      expect(queryAll(host.svg, 'g.node')).toHaveLength(10);
    });
  });

  it('does not make leaves focusable', () => {
    draw(new Set(), freshMemory());
    const leaves = queryAll(host.svg, 'g.node[role="img"]');
    expect(leaves).toHaveLength(9);
    leaves.forEach((leaf) => {
      expect(leaf.hasAttribute('tabindex')).toBe(false);
    });
  });
});
