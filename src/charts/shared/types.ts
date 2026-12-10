export interface TooltipRow {
  readonly label: string;
  readonly value: string;
}

export interface TooltipData {
  /** Anchor position in pixels, relative to the chart container. */
  readonly x: number;
  readonly y: number;
  readonly title: string;
  readonly rows: readonly TooltipRow[];
  /** Optional series colour, shown as a swatch next to the title. */
  readonly color?: string;
}

/** The tooltip API a renderer receives. Both functions are referentially stable. */
export interface TooltipHandlers {
  readonly show: (data: TooltipData) => void;
  readonly hide: () => void;
}

/** Every renderer returns one of these; the owning effect calls it on re-render or unmount. */
export type Cleanup = () => void;
