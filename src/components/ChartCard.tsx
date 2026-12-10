import { useId, type ReactNode } from 'react';
import { ChartErrorBoundary } from './ChartErrorBoundary';

export interface DataTableSpec {
  readonly caption: string;
  readonly columns: readonly string[];
  readonly rows: readonly (readonly string[])[];
}

interface ChartCardProps {
  title: string;
  description: string;
  /** Tabular view of the chart's data: an accessible, non-visual alternative. */
  table: DataTableSpec;
  className?: string;
  children: ReactNode;
}

/**
 * Card frame for one chart: heading, description, the chart (isolated by an error boundary),
 * and a disclosure with the underlying data as a table.
 */
export function ChartCard({ title, description, table, className = '', children }: ChartCardProps) {
  const headingId = useId();

  return (
    <section
      aria-labelledby={headingId}
      className={`flex min-w-0 flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6 ${className}`}
    >
      <header className="mb-4">
        <h2 id={headingId} className="text-base font-semibold text-slate-900 sm:text-lg">
          {title}
        </h2>
        <p className="mt-1 text-sm text-slate-600">{description}</p>
      </header>

      <div className="flex-1">
        <ChartErrorBoundary name={`${title} chart`}>{children}</ChartErrorBoundary>
      </div>

      <details className="mt-4 border-t border-slate-100 pt-3 text-sm">
        <summary className="cursor-pointer select-none rounded text-slate-600 hover:text-slate-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500">
          View data table
        </summary>
        <div className="mt-3 max-h-64 overflow-auto">
          <table className="w-full text-left text-xs">
            <caption className="sr-only">{table.caption}</caption>
            <thead className="sticky top-0 bg-white text-slate-500">
              <tr>
                {table.columns.map((column) => (
                  <th key={column} scope="col" className="py-1.5 pr-4 font-medium">
                    {column}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 tabular-nums text-slate-800">
              {table.rows.map((row, rowIndex) => (
                // Rows are static and never reordered, so the index is a stable key.
                <tr key={rowIndex}>
                  {row.map((cell, cellIndex) => (
                    <td key={table.columns[cellIndex] ?? cellIndex} className="py-1.5 pr-4">
                      {cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
