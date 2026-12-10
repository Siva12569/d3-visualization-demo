import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('renders a titled card for each of the five charts', () => {
    render(<App />);
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(
      'Business performance dashboard',
    );
    const headings = screen.getAllByRole('heading', { level: 2 }).map((h) => h.textContent);
    expect(headings).toEqual([
      'Monthly revenue, 2025',
      'Advertising spend vs. revenue',
      'Sales by product category',
      'Website traffic sources',
      'Company structure',
    ]);
  });

  it('gives every chart an accessible name and draws it from the measured size', () => {
    render(<App />);
    const charts = screen.getAllByRole('group').filter((el) => el.tagName.toLowerCase() === 'svg');
    expect(charts).toHaveLength(5);
    charts.forEach((chart) => {
      expect(chart).toHaveAccessibleName();
      expect(chart.getAttribute('width')).toBe('800');
      expect(chart.querySelector('g.plot')).not.toBeNull();
    });
  });

  it('shows a tooltip on keyboard focus and dismisses it with Escape', async () => {
    render(<App />);
    const bar = screen.getByRole('img', { name: 'Electronics: 128 units sold' });
    fireEvent.focus(bar);
    const tooltip = await screen.findByTestId('chart-tooltip');
    expect(within(tooltip).getByText('Electronics')).toBeInTheDocument();
    expect(within(tooltip).getByText('128')).toBeInTheDocument();

    fireEvent.keyDown(bar, { key: 'Escape' });
    await waitFor(() => {
      expect(screen.queryByTestId('chart-tooltip')).not.toBeInTheDocument();
    });
  });

  it('collapses and expands a tree branch from the keyboard', async () => {
    render(<App />);
    const engineering = screen.getByRole('button', { name: /^Engineering, expanded/ });
    fireEvent.keyDown(engineering, { key: 'Enter' });
    await waitFor(() => {
      expect(engineering).toHaveAttribute('aria-expanded', 'false');
    });
    fireEvent.keyDown(engineering, { key: 'Enter' });
    await waitFor(() => {
      expect(engineering).toHaveAttribute('aria-expanded', 'true');
    });
  });

  it('collapses and expands every branch with the toolbar buttons', async () => {
    render(<App />);
    const collapseAll = screen.getByRole('button', { name: 'Collapse all' });
    const expandAll = screen.getByRole('button', { name: 'Expand all' });
    expect(expandAll).toBeDisabled();

    fireEvent.click(collapseAll);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Product, collapsed/ })).toBeInTheDocument();
    });
    expect(collapseAll).toBeDisabled();

    fireEvent.click(expandAll);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Product, expanded/ })).toBeInTheDocument();
    });
  });

  it('offers a data table for every chart', () => {
    render(<App />);
    expect(screen.getAllByText('View data table')).toHaveLength(5);
    expect(screen.getAllByRole('table', { hidden: true })).toHaveLength(5);
  });

  it('renders the legends with every category', () => {
    render(<App />);
    expect(
      within(screen.getByRole('list', { name: 'Traffic sources' })).getAllByRole('listitem'),
    ).toHaveLength(7);
    expect(
      within(screen.getByRole('list', { name: 'Acquisition channels' })).getAllByRole('listitem'),
    ).toHaveLength(4);
  });
});
