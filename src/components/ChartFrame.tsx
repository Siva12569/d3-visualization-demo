import { useId, type KeyboardEvent, type ReactNode, type RefObject } from 'react';
import type { TooltipData } from '../charts/shared/types';
import { ChartTooltip } from './ChartTooltip';

interface ChartFrameProps {
  containerRef: RefObject<HTMLDivElement | null>;
  svgRef: RefObject<SVGSVGElement | null>;
  /** Accessible name of the chart. */
  label: string;
  /** Accessible description: what the chart shows and how to interact with it. */
  description: string;
  tooltip: TooltipData | null;
  /** Called when the user presses Escape, so the tooltip can be dismissed (WCAG 1.4.13). */
  onDismissTooltip?: () => void;
  width: number;
  /** Tailwind height classes for the measured container. */
  heightClass: string;
  children?: ReactNode;
}

/**
 * The measured, relatively positioned box every chart renders into. React owns the
 * container, the empty <svg> element, its accessible description, and the tooltip.
 * D3 owns everything inside the SVG.
 */
export function ChartFrame({
  containerRef,
  svgRef,
  label,
  description,
  tooltip,
  onDismissTooltip,
  width,
  heightClass,
  children,
}: ChartFrameProps) {
  const descriptionId = useId();

  const handleKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === 'Escape' && onDismissTooltip) onDismissTooltip();
  };

  return (
    // Keyboard events bubble from the focusable marks inside the SVG; this wrapper only listens.
    // eslint-disable-next-line jsx-a11y/no-static-element-interactions
    <div ref={containerRef} className={`relative w-full ${heightClass}`} onKeyDown={handleKeyDown}>
      <p id={descriptionId} className="sr-only">
        {description}
      </p>
      <svg
        ref={svgRef}
        role="group"
        aria-label={label}
        aria-roledescription="chart"
        aria-describedby={descriptionId}
        className="absolute inset-0 block h-full w-full"
      />
      <ChartTooltip tooltip={tooltip} containerWidth={width} />
      {children}
    </div>
  );
}
