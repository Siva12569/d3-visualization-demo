import { memo, useEffect, useMemo } from 'react';
import { scaleOrdinal } from 'd3-scale';
import { ChartFrame } from '../components/ChartFrame';
import { Legend, type LegendItem } from '../components/Legend';
import type { TrafficSource } from '../types/chart-data';
import { toDonutModel } from './donut/model';
import { renderDonutChart } from './donut/render';
import { hasArea } from './shared/dimensions';
import { formatPercent } from './shared/format';
import { CATEGORICAL_COLORS } from './shared/theme';
import { useChart } from './shared/useChart';

export interface DonutChartProps {
  readonly data: readonly TrafficSource[];
  /** Accessible name of the chart. */
  readonly label: string;
  /** Unit name for values in tooltips and the centre label, e.g. "share points". */
  readonly valueUnit: string;
  /** Accessible name of the legend. */
  readonly legendTitle: string;
}

/** Part-to-whole donut chart: pie layout + arc generator, categorical colours, legend and tooltip. */
export const DonutChart = memo(function DonutChart({
  data,
  label,
  valueUnit,
  legendTitle,
}: DonutChartProps) {
  const { containerRef, svgRef, size, tooltip, tooltipHandlers } = useChart();
  const model = useMemo(() => toDonutModel(data), [data]);

  // Colour follows the category (fixed palette order), shared by the chart and the legend.
  const color = useMemo(() => {
    const scale = scaleOrdinal<string, string>()
      .domain(model.items.map((d) => d.category))
      .range(CATEGORICAL_COLORS);
    return (category: string) => scale(category);
  }, [model]);

  const legendItems = useMemo<LegendItem[]>(
    () =>
      model.items.map((d) => ({
        key: d.category,
        label: d.category,
        color: color(d.category),
        detail: formatPercent(d.share),
      })),
    [model, color],
  );

  useEffect(() => {
    const svgElement = svgRef.current;
    if (!svgElement || !hasArea(size) || model.total <= 0) return undefined;
    return renderDonutChart(svgElement, model, {
      size,
      valueUnit,
      color,
      tooltip: tooltipHandlers,
    });
  }, [svgRef, model, size, valueUnit, color, tooltipHandlers]);

  return (
    <div className="flex flex-col items-center gap-6 sm:flex-row">
      <div className="w-full sm:flex-1">
        <ChartFrame
          containerRef={containerRef}
          svgRef={svgRef}
          label={label}
          description={`Donut chart with ${String(model.items.length)} segments. Tab to each segment to hear its value and share; press Escape to hide the tooltip.`}
          tooltip={tooltip}
          onDismissTooltip={tooltipHandlers.hide}
          width={size.width}
          heightClass="h-64 sm:h-72"
        />
      </div>
      <div className="w-full max-w-xs sm:w-48">
        <Legend title={legendTitle} items={legendItems} layout="column" />
      </div>
    </div>
  );
});
