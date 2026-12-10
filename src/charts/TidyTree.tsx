import { memo, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChartFrame } from '../components/ChartFrame';
import type { OrgNode } from '../types/chart-data';
import { hasArea } from './shared/dimensions';
import { useChart } from './shared/useChart';
import { collectBranchIds, toggleId, withIds } from './tree/model';
import { renderTidyTree, type TreeRenderMemory } from './tree/render';

export interface TidyTreeProps {
  readonly data: OrgNode;
  /** Accessible name of the chart. */
  readonly label: string;
}

const BUTTON_CLASS =
  'rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 disabled:cursor-not-allowed disabled:opacity-40';

/** Expandable tidy tree: d3.hierarchy + d3.tree layout, horizontal links, click/keyboard collapse. */
export const TidyTree = memo(function TidyTree({ data, label }: TidyTreeProps) {
  const { containerRef, svgRef, size } = useChart();
  const root = useMemo(() => withIds(data), [data]);
  const branchIds = useMemo(() => collectBranchIds(root), [root]);
  const [collapsed, setCollapsed] = useState<ReadonlySet<string>>(() => new Set());
  const memory = useRef<TreeRenderMemory>({ positions: new Map(), collapsed: null });

  const toggle = useCallback((id: string) => {
    setCollapsed((previous) => toggleId(previous, id));
  }, []);

  useEffect(() => {
    const svgElement = svgRef.current;
    if (!svgElement || !hasArea(size)) return undefined;
    return renderTidyTree(svgElement, root, {
      size,
      collapsed,
      onToggle: toggle,
      memory: memory.current,
    });
  }, [svgRef, root, size, collapsed, toggle]);

  const allExpanded = collapsed.size === 0;
  const allCollapsed = branchIds.every((id) => collapsed.has(id));

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-slate-600">
          Click a department, or focus it and press Enter, to collapse or expand its branch.
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setCollapsed(new Set());
            }}
            disabled={allExpanded}
            className={BUTTON_CLASS}
          >
            Expand all
          </button>
          <button
            type="button"
            onClick={() => {
              setCollapsed(new Set(branchIds));
            }}
            disabled={allCollapsed}
            className={BUTTON_CLASS}
          >
            Collapse all
          </button>
        </div>
      </div>
      <ChartFrame
        containerRef={containerRef}
        svgRef={svgRef}
        label={label}
        description="Tree diagram of the company structure. Department nodes are buttons that collapse or expand their branch."
        tooltip={null}
        width={size.width}
        heightClass="h-80 sm:h-96"
      />
    </div>
  );
});
