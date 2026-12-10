import { act, render, renderHook, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useElementSize } from './useElementSize';
import { useTooltip } from './useTooltip';

function Measured() {
  const [ref, size] = useElementSize<HTMLDivElement>();
  return <div ref={ref}>{`${String(size.width)}x${String(size.height)}`}</div>;
}

describe('useElementSize', () => {
  it('measures the element before paint', () => {
    render(<Measured />);
    expect(screen.getByText('800x400')).toBeInTheDocument();
  });
});

describe('useTooltip', () => {
  it('shows and hides with stable callbacks', () => {
    const { result, rerender } = renderHook(() => useTooltip());
    const { showTooltip, hideTooltip } = result.current;
    act(() => {
      showTooltip({ x: 1, y: 2, title: 't', rows: [] });
    });
    expect(result.current.tooltip?.title).toBe('t');
    act(() => {
      hideTooltip();
    });
    expect(result.current.tooltip).toBeNull();
    rerender();
    expect(result.current.showTooltip).toBe(showTooltip);
    expect(result.current.hideTooltip).toBe(hideTooltip);
  });
});
