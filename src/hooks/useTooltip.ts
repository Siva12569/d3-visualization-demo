import { useCallback, useState } from 'react';
import type { TooltipData } from '../charts/shared/types';

/** Tooltip state for one chart. `showTooltip` and `hideTooltip` are referentially stable. */
export function useTooltip() {
  const [tooltip, setTooltip] = useState<TooltipData | null>(null);
  const showTooltip = useCallback((data: TooltipData) => {
    setTooltip(data);
  }, []);
  const hideTooltip = useCallback(() => {
    setTooltip(null);
  }, []);
  return { tooltip, showTooltip, hideTooltip };
}
