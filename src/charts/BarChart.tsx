import { memo, useEffect, useMemo, useRef } from 'react';
import { ChartFrame } from '../components/ChartFrame';
import type { SalesRecord } from '../types/chart-data';
import { sanitizeSales } from './bar/model';
import { renderBarChart, type BarAnimationState } from './bar/render';
import { hasArea } from './shared/dimensions';
import { useChart } from './shared/useChart';

export interface BarChartProps {
  readonly data: readonly SalesRecord[];
  /** Accessible name of the chart. */
  readonly label: string;
  readonly xTitle: string;
  readonly yTitle: string;
}

/** Categorical bar chart: band scale (x), linear scale (y), value labels, animated entrance. */
export const BarChart = memo(function BarChart({ data, label, xTitle, yTitle }: BarChartProps) {
  const { containerRef, svgRef, size, tooltip, tooltipHandlers } = useChart();
  const records = useMemo(() => sanitizeSales(data), [data]);
  const animation = useRef<BarAnimationState>({ enterEndsAt: null });

  useEffect(() => {
    const svgElement = svgRef.current;
    if (!svgElement || !hasArea(size)) return undefined;
    return renderBarChart(svgElement, records, {
      size,
      xTitle,
      yTitle,
      tooltip: tooltipHandlers,
      animation: animation.current,
    });
  }, [svgRef, records, size, xTitle, yTitle, tooltipHandlers]);

  return (
    <ChartFrame
      containerRef={containerRef}
      svgRef={svgRef}
      label={label}
      description={`Bar chart of ${String(records.length)} categories. Tab to each bar to hear its value; press Escape to hide the tooltip.`}
      tooltip={tooltip}
      onDismissTooltip={tooltipHandlers.hide}
      width={size.width}
      heightClass="h-80 sm:h-96"
    />
  );
});
