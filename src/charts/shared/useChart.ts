import { useMemo, useRef } from 'react';
import { useElementSize } from '../../hooks/useElementSize';
import { useTooltip } from '../../hooks/useTooltip';
import type { TooltipHandlers } from './types';

/**
 * Shared plumbing for every chart component: a measured container, the SVG ref D3 renders
 * into, and tooltip state with stable handlers (safe to list as effect dependencies).
 */
export function useChart() {
  const [containerRef, size] = useElementSize<HTMLDivElement>();
  const svgRef = useRef<SVGSVGElement>(null);
  const { tooltip, showTooltip, hideTooltip } = useTooltip();
  const tooltipHandlers = useMemo<TooltipHandlers>(
    () => ({ show: showTooltip, hide: hideTooltip }),
    [showTooltip, hideTooltip],
  );
  return { containerRef, svgRef, size, tooltip, tooltipHandlers };
}
