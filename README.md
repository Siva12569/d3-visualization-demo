# React + D3.js Data Visualization

A dashboard with five interactive, responsive charts: a line chart, bar chart, donut chart, expandable tidy tree, and scatter plot. Built with React, strict TypeScript, Tailwind CSS and D3 v7. Every chart is drawn from the JSON datasets in [`src/data/`](src/data/).

## Prerequisites

| Tool    | Version                                                     |
| ------- | ----------------------------------------------------------- |
| Node.js | **20.19+ or 22.12+** (required by Vite 8; `.nvmrc` pins 22) |
| npm     | 10+ (pnpm also works)                                       |

> The brief lists Node 18+. The current stable Vite release (required by the brief) no longer supports Node 18, so the minimum is 20.19. It is declared in `package.json#engines`.

## Getting started

```bash
nvm use            # optional: picks up .nvmrc
npm ci             # clean, lockfile-exact install
npm run dev        # http://localhost:5173
```

## Scripts

| Script                  | Purpose                                                          |
| ----------------------- | ---------------------------------------------------------------- |
| `npm run dev`           | Vite dev server with hot reload                                  |
| `npm run build`         | Type-check, then production bundle in `dist/`                    |
| `npm run preview`       | Serve the production build locally                               |
| `npm run typecheck`     | `tsc --noEmit` in strict mode                                    |
| `npm run lint`          | ESLint with type-aware rules; fails on any warning               |
| `npm run format`        | Prettier (with Tailwind class sorting); `format:check` to verify |
| `npm test`              | Vitest + Testing Library (jsdom)                                 |
| `npm run test:coverage` | Tests with V8 coverage and enforced thresholds                   |
| `npm run validate`      | Everything CI runs: format, lint, type-check, tests, build       |

CI ([`.github/workflows/ci.yml`](.github/workflows/ci.yml)) runs the same steps on every push and pull request.

## Tech stack

| Area      | Choice                                                                                                                                                                                                        |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Framework | React 19, Vite 8 (React + TypeScript setup)                                                                                                                                                                   |
| Language  | TypeScript 6 in `strict` mode, plus `noUncheckedIndexedAccess`, `noImplicitOverride`, `noImplicitReturns`. No `any` (enforced by lint).                                                                       |
| Styling   | Tailwind CSS 3 for all styling, including classes D3 applies to SVG elements                                                                                                                                  |
| Charts    | D3 v7 as its separate modules: `d3-scale`, `d3-selection`, `d3-shape`, `d3-axis`, `d3-hierarchy`, `d3-array`, `d3-transition`, `d3-format`, `d3-time-format`, `d3-color`, each with its `@types/d3-*` package |
| Quality   | ESLint 9 (`typescript-eslint` strict + stylistic type-checked, `react-hooks`, `jsx-a11y`), Prettier, EditorConfig                                                                                             |
| Testing   | Vitest, Testing Library, jsdom, V8 coverage                                                                                                                                                                   |

TypeScript is pinned to 6.0.x rather than 7 because `typescript-eslint` does not support TypeScript 7 yet, and type-aware linting is worth more here.

## Architecture

```
src/
├── App.tsx                    Dashboard layout (composition only)
├── charts/
│   ├── index.ts               Public API: the five chart components
│   ├── LineChart.tsx …        React components: lifecycle and wiring only
│   ├── line/  bar/  donut/  tree/  scatter/
│   │   ├── model.ts           Pure data logic: cleaning, domains, layout. No DOM.
│   │   └── render.ts          Imperative D3 drawing; returns a cleanup function
│   └── shared/
│       ├── d3-helpers.ts      Margin convention, layers, axes, gridlines, cleanup
│       ├── dimensions.ts      Size / margin / plot-area types
│       ├── useChart.ts        Measured container + SVG ref + tooltip handlers
│       ├── data.ts  format.ts  theme.ts  a11y.ts  types.ts
├── components/                ChartCard, ChartFrame, ChartTooltip, Legend, ChartErrorBoundary
├── dashboard/dataTables.ts    Builders for each chart's accessible data table
├── data/                      JSON datasets (unchanged from the brief) + typed exports
├── hooks/                     useElementSize (ResizeObserver), useTooltip
├── types/chart-data.ts        Dataset interfaces
└── test/                      Test setup (jsdom polyfills) and render helpers
```

Each chart has three layers, each with one responsibility:

1. **Model (`model.ts`).** Pure functions that turn raw records into what the chart draws. They drop invalid or duplicate records, compute domains, shares and tree layouts, and decide when labels rotate. No DOM access, so unit tests are fast and exact.
2. **Renderer (`render.ts`).** `renderXChart(svg, model, options): Cleanup`. All D3 DOM work: scales, axes, keyed joins, transitions and event handlers. It has no React dependency and is tested directly against jsdom.
3. **Component (`XChart.tsx`).** Memoised React component. It derives the model with `useMemo`, then calls the renderer from a single `useEffect` and returns the renderer's cleanup.

### Who owns the DOM

React renders the card, the measured container, an empty `<svg>`, the legend and the tooltip. D3 owns everything inside the SVG. React never renders children into a chart SVG, and D3 never touches anything outside it. The chart's accessible description is a visually hidden `<p>` next to the SVG, linked with `aria-describedby`.

### Updates, performance and cleanup

- **Redraws only when inputs change.** The draw effect depends on the model, the measured size and stable callbacks. `useElementSize` returns the same object while the rounded size is unchanged, and the tooltip callbacks are memoised, so other state changes (including the chart's own tooltip) never redraw it.
- **No duplicate elements.** Every join is keyed (date, category, campaign id or tree path) and layers are reused through `layer()`. Renderer tests check this across resizes.
- **Resizing.** The first measurement happens synchronously in a layout effect, so the first paint already has content. Later measurements come from a `ResizeObserver`, batched to one per animation frame.
- **Cleanup.** All listeners are registered in the `.chart` namespace. Every cleanup interrupts transitions, removes those listeners, restores the resting state and hides the tooltip. The resize hook disconnects its observer and cancels pending frames.
- **Error isolation.** Each chart sits inside a `ChartErrorBoundary`, so one failing chart doesn't take down the dashboard.

### Data robustness

The JSON is type-checked at compile time when it is assigned to typed exports. At runtime the models also defend against bad data: non-finite numbers, unparseable dates, blank labels and duplicate keys are dropped rather than drawn as `NaN` or merged in a keyed join. Duplicate sibling names in the tree get unique ids. Empty datasets render empty axes without throwing.

## Requirements coverage

| Requirement          | Implementation                                                                                                                                                                                    |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| REQ-LINE-01/02/03    | `scaleUtc` + `scaleLinear`, `d3.line`, gridlines. A hover overlay snaps to the nearest month; markers are focusable. The active point gets a guide line and a larger dot.                         |
| REQ-BAR-01/02/03/04  | `scaleBand` + `scaleLinear`, value label on every bar, highlight + tooltip on hover/focus. Staggered grow-from-baseline transition on first load only; it survives an early resize.               |
| REQ-PIE-01/02/03     | `d3.pie` + `d3.arc` donut, `scaleOrdinal` colours, legend with percentages, tooltip with category / value / percentage.                                                                           |
| REQ-TREE-01/02/03    | `d3.hierarchy` + `d3.tree`, `linkHorizontal`. Branches are `role="button"` with `aria-expanded` and toggle on click, Enter or Space, with animated enter/exit. Expand all / Collapse all buttons. |
| REQ-SCATTER-01/02/03 | Separate linear scales, `scaleOrdinal` colour **and** shape per channel, legend, tooltip with all four fields, axis titles.                                                                       |
| REQ-NF-01…06         | See "Updates, performance and cleanup" above. A clean `npm ci && npm run build` passes, and CI checks it.                                                                                         |

## Accessibility

- Each chart SVG is a named `role="group"` with a description of what it shows and how to use it.
- Bars, points, donut segments and tree branches are reachable with Tab and have descriptive accessible names. Decorative layers (axes, gridlines, labels) are `aria-hidden`.
- Tooltips are dismissed with Escape (WCAG 1.4.13). Every chart card has a "View data table" panel showing the same data as a table.
- Information never depends on colour alone: donut segments carry percentage labels and the legend lists values, scatter channels use colour and shape, and tooltips always name the category.
- Tree focus rings use CSS `:focus-visible`, so they stay visible across redraws. Leaves and links use slate-500/400 to meet non-text contrast. Motion respects `prefers-reduced-motion`. A "Skip to charts" link is provided.

## Testing

**83 tests across 15 files**, with 97% statement coverage. CI fails if coverage drops below the thresholds in `vite.config.ts`.

| Kind        | Location                                            | What it covers                                                                                         |
| ----------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| Unit        | `charts/*/model.test.ts`, `charts/shared/*.test.ts` | Data cleaning, domains, layout, formatting, edge cases (empty, NaN, duplicates)                        |
| Renderer    | `charts/*/render.test.ts`                           | Element counts, no duplicates after resize, ARIA attributes, tooltip content, listener cleanup         |
| Component   | `components/`, `hooks/`                             | Error boundary, tooltip placement, size measurement, stable callbacks                                  |
| Integration | `App.test.tsx`                                      | Five charts render from measured sizes; keyboard tooltip + Escape; tree toggling; legends; data tables |

jsdom has no layout, `ResizeObserver`, `matchMedia` or SVG transform lists. [`src/test/setup.ts`](src/test/setup.ts) provides small, documented stand-ins for these.

## Assumptions

- Revenue and ad spend are in USD thousands (`$42K`), as the dataset descriptions state.
- Dates are parsed and shown in UTC, so a month never shifts to the previous one in western time zones.
- Bars follow the dataset order (not sorted), matching the reference figure.
- Both scatter axes start at zero for an honest comparison of spend and revenue.
- The dashboard uses a light theme only.
