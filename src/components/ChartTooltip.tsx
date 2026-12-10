import type { TooltipData } from '../charts/shared/types';

interface ChartTooltipProps {
  tooltip: TooltipData | null;
  containerWidth: number;
}

/** Above this many pixels from the top, the tooltip opens above its anchor; otherwise below. */
const FLIP_BELOW_THRESHOLD = 90;

function horizontalAlignment(x: number, containerWidth: number): string {
  if (x < containerWidth * 0.3) return '-translate-x-3';
  if (x > containerWidth * 0.7) return '-translate-x-[calc(100%-12px)]';
  return '-translate-x-1/2';
}

/**
 * HTML tooltip rendered by React next to (not inside) the D3-owned SVG. It aligns away from
 * the container edges and opens below the anchor near the top, so it is never clipped.
 * It is hidden from assistive technology: every focusable mark has the same content in its
 * accessible name.
 */
export function ChartTooltip({ tooltip, containerWidth }: ChartTooltipProps) {
  if (!tooltip) return null;

  const vertical =
    tooltip.y < FLIP_BELOW_THRESHOLD ? 'translate-y-4' : '-translate-y-[calc(100%+14px)]';

  return (
    <div
      aria-hidden="true"
      data-testid="chart-tooltip"
      className={`pointer-events-none absolute z-10 min-w-36 rounded-lg bg-slate-900/95 px-3 py-2 text-xs text-white shadow-lg ring-1 ring-black/5 ${horizontalAlignment(tooltip.x, containerWidth)} ${vertical}`}
      style={{ left: tooltip.x, top: tooltip.y }}
    >
      <p className="mb-1 flex items-center gap-2 font-semibold">
        {tooltip.color && (
          <span
            className="inline-block h-2.5 w-2.5 shrink-0 rounded-full ring-1 ring-white/60"
            style={{ backgroundColor: tooltip.color }}
          />
        )}
        {tooltip.title}
      </p>
      <dl className="grid grid-cols-[auto_auto] gap-x-4 gap-y-0.5">
        {tooltip.rows.map((row) => (
          <div key={row.label} className="contents">
            <dt className="text-slate-300">{row.label}</dt>
            <dd className="text-right font-medium tabular-nums">{row.value}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}
