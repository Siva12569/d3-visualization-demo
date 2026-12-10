import { memo, useEffect, useMemo } from 'react';
import { scaleOrdinal } from 'd3-scale';
import type { SymbolType } from 'd3-shape';
import { ChartFrame } from '../components/ChartFrame';
import { Legend, type LegendItem } from '../components/Legend';
import type { CampaignRecord } from '../types/chart-data';
import { channelsOf, CHANNEL_SYMBOLS, sanitizeCampaigns } from './scatter/model';
import { renderScatterPlot } from './scatter/render';
import { hasArea } from './shared/dimensions';
import { CATEGORICAL_COLORS } from './shared/theme';
import { useChart } from './shared/useChart';

export interface ScatterPlotProps {
  readonly data: readonly CampaignRecord[];
  /** Accessible name of the chart. */
  readonly label: string;
  readonly xTitle: string;
  readonly yTitle: string;
  /** Accessible name of the legend. */
  readonly legendTitle: string;
}

/** Scatter plot: independent linear scales, channel colour + shape, legend and tooltip. */
export const ScatterPlot = memo(function ScatterPlot({
  data,
  label,
  xTitle,
  yTitle,
  legendTitle,
}: ScatterPlotProps) {
  const { containerRef, svgRef, size, tooltip, tooltipHandlers } = useChart();
  const records = useMemo(() => sanitizeCampaigns(data), [data]);
  const channels = useMemo(() => channelsOf(records), [records]);

  // Encodings are shared by the chart and the legend so they can never disagree.
  const encodings = useMemo(() => {
    const colorScale = scaleOrdinal<string, string>().domain(channels).range(CATEGORICAL_COLORS);
    const shapeScale = scaleOrdinal<string, SymbolType>().domain(channels).range(CHANNEL_SYMBOLS);
    return {
      color: (channel: string) => colorScale(channel),
      shape: (channel: string) => shapeScale(channel),
    };
  }, [channels]);

  const legendItems = useMemo<LegendItem[]>(
    () =>
      channels.map((channel) => ({
        key: channel,
        label: channel,
        color: encodings.color(channel),
        shape: encodings.shape(channel),
      })),
    [channels, encodings],
  );

  useEffect(() => {
    const svgElement = svgRef.current;
    if (!svgElement || !hasArea(size)) return undefined;
    return renderScatterPlot(svgElement, records, {
      size,
      xTitle,
      yTitle,
      color: encodings.color,
      shape: encodings.shape,
      tooltip: tooltipHandlers,
    });
  }, [svgRef, records, size, xTitle, yTitle, encodings, tooltipHandlers]);

  return (
    <div>
      <div className="mb-3">
        <Legend title={legendTitle} items={legendItems} />
      </div>
      <ChartFrame
        containerRef={containerRef}
        svgRef={svgRef}
        label={label}
        description={`Scatter plot of ${String(records.length)} campaigns. Tab to each point to hear its values; press Escape to hide the tooltip.`}
        tooltip={tooltip}
        onDismissTooltip={tooltipHandlers.hide}
        width={size.width}
        heightClass="h-72 sm:h-80"
      />
    </div>
  );
});
