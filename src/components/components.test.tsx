import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ChartErrorBoundary } from './ChartErrorBoundary';
import { ChartTooltip } from './ChartTooltip';

function Broken(): never {
  throw new Error('render failure');
}

describe('ChartErrorBoundary', () => {
  it('contains a failing chart and offers a retry', () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const onError = vi.fn();
    render(
      <ChartErrorBoundary name="Line chart" onError={onError}>
        <Broken />
      </ChartErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('The Line chart could not be displayed.');
    expect(onError).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }));
    expect(onError).toHaveBeenCalledTimes(2);
  });

  it('renders children when nothing fails', () => {
    render(
      <ChartErrorBoundary name="Line chart">
        <p>chart</p>
      </ChartErrorBoundary>,
    );
    expect(screen.getByText('chart')).toBeInTheDocument();
  });
});

describe('ChartTooltip', () => {
  const base = { title: 'Title', rows: [{ label: 'Value', value: '1' }] };

  it('renders nothing without data', () => {
    const { container } = render(<ChartTooltip tooltip={null} containerWidth={500} />);
    expect(container).toBeEmptyDOMElement();
  });

  it('is hidden from assistive technology', () => {
    render(<ChartTooltip tooltip={{ ...base, x: 250, y: 200 }} containerWidth={500} />);
    expect(screen.getByTestId('chart-tooltip')).toHaveAttribute('aria-hidden', 'true');
  });

  it.each([
    [20, '-translate-x-3'],
    [250, '-translate-x-1/2'],
    [480, '-translate-x-[calc(100%-12px)]'],
  ])('aligns away from the container edge at x=%i', (x, expected) => {
    render(<ChartTooltip tooltip={{ ...base, x, y: 200 }} containerWidth={500} />);
    expect(screen.getByTestId('chart-tooltip').className).toContain(expected);
  });

  it('opens below the anchor near the top edge', () => {
    render(<ChartTooltip tooltip={{ ...base, x: 250, y: 10 }} containerWidth={500} />);
    expect(screen.getByTestId('chart-tooltip').className).toContain('translate-y-4');
  });
});
