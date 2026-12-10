import { symbol, type SymbolType } from 'd3-shape';

export interface LegendItem {
  readonly key: string;
  readonly label: string;
  readonly color: string;
  /** Optional marker shape; defaults to a rounded square swatch. */
  readonly shape?: SymbolType;
  /** Optional value shown right-aligned next to the label. */
  readonly detail?: string;
}

interface LegendProps {
  items: readonly LegendItem[];
  /** Accessible name of the legend list. */
  title: string;
  layout?: 'row' | 'column';
}

const SYMBOL_AREA = 64;

/** HTML legend. Marker shapes use their own small SVG, separate from the D3-owned chart SVG. */
export function Legend({ items, title, layout = 'row' }: LegendProps) {
  const listClass = layout === 'row' ? 'flex flex-wrap gap-x-4 gap-y-1.5' : 'flex flex-col gap-1.5';

  return (
    <ul aria-label={title} className={`${listClass} text-xs text-slate-700`}>
      {items.map((item) => (
        <li key={item.key} className="flex items-center gap-2">
          {item.shape ? (
            <svg aria-hidden="true" viewBox="-7 -7 14 14" className="h-3.5 w-3.5 shrink-0">
              <path d={symbol(item.shape, SYMBOL_AREA)() ?? undefined} fill={item.color} />
            </svg>
          ) : (
            <span
              aria-hidden="true"
              className="inline-block h-3 w-3 shrink-0 rounded-sm"
              style={{ backgroundColor: item.color }}
            />
          )}
          <span>{item.label}</span>
          {item.detail && (
            <span className="ml-auto pl-2 font-medium tabular-nums text-slate-900">
              {item.detail}
            </span>
          )}
        </li>
      ))}
    </ul>
  );
}
