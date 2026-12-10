import { memo, useEffect, useMemo } from 'react';
import { ChartFrame } from '../components/ChartFrame';
import type { RevenuePoint } from '../types/chart-data';
import { toTimeSeries } from './line/model';
import { renderLineChart } from './line/render';
import { hasArea } from './shared/dimensions';
import { useChart } from './shared/useChart';

export interface LineChartProps {
  readonly data: readonly RevenuePoint[];
  /** Accessible name of the chart. */
  readonly label: string;
  readonly xTitle: string;
  readonly yTitle: string;
}

/** Time-series line chart: UTC time scale (x), linear scale (y), gridlines, hover/focus tooltip. */
export const LineChart = memo(function LineChart({ data, label, xTitle, yTitle }: LineChartProps) {
  const { containerRef, svgRef, size, tooltip, tooltipHandlers } = useChart();
  const points = useMemo(() => toTimeSeries(data), [data]);

  useEffect(() => {
    const svgElement = svgRef.current;
    if (!svgElement || !hasArea(size)) return undefined;
    return renderLineChart(svgElement, points, { size, xTitle, yTitle, tooltip: tooltipHandlers });
  }, [svgRef, points, size, xTitle, yTitle, tooltipHandlers]);

  return (
    <ChartFrame
      containerRef={containerRef}
      svgRef={svgRef}
      label={label}
      description={`Line chart of ${String(points.length)} monthly values. Tab to each point to hear its value; press Escape to hide the tooltip.`}
      tooltip={tooltip}
      onDismissTooltip={tooltipHandlers.hide}
      width={size.width}
      heightClass="h-72 sm:h-80"
    />
  );
});
