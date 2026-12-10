import { vi } from 'vitest';
import type { TooltipHandlers } from '../charts/shared/types';

export const SIZE = { width: 800, height: 400 } as const;

/** A detached-from-React SVG element attached to the document, plus tooltip spies. */
export function createChartHost() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  document.body.append(svg);
  const tooltip = { show: vi.fn(), hide: vi.fn() } satisfies TooltipHandlers;
  const dispose = () => {
    svg.remove();
  };
  return { svg, tooltip, dispose };
}

export function queryAll(root: ParentNode, selector: string): Element[] {
  return Array.from(root.querySelectorAll(selector));
}
