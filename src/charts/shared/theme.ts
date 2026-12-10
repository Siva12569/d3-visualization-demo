/**
 * Categorical palette. The slot order is fixed and was chosen so adjacent hues remain
 * distinguishable under common colour-vision deficiencies. Colour is never the only cue:
 * every chart pairs it with text labels, a legend, or marker shape.
 */
export const CATEGORICAL_COLORS = [
  '#257de0', // blue
  '#f47230', // orange
  '#00b894', // aqua
  '#f2a600', // yellow
  '#ee7fac', // magenta
  '#008a17', // green
  '#6a4ce2', // violet
  '#ec4647', // red
] as const;

export const CHART_COLORS = {
  accent: '#257de0',
  accentStrong: '#1757ac',
  surface: '#ffffff',
  inkStrong: '#0f172a',
  /** slate-500: meets the 3:1 non-text contrast minimum on white for meaningful marks. */
  inkMuted: '#64748b',
} as const;

export const TRANSITION_MS = {
  hover: 150,
  enter: 700,
  enterStagger: 40,
  layout: 450,
} as const;

/** Tailwind classes applied by D3 to axis groups (tick lines and labels use `currentColor`). */
export const AXIS_CLASS = 'font-sans text-[11px] text-slate-600';
export const GRID_CLASS = 'text-slate-200';
export const AXIS_TITLE_CLASS = 'fill-slate-700 text-xs font-medium';
