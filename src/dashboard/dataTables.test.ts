import { describe, expect, it } from 'vitest';
import { companyStructure, monthlyRevenue } from '../data';
import { revenueTable, structureTable } from './dataTables';

describe('data tables', () => {
  it('formats the revenue table', () => {
    const table = revenueTable(monthlyRevenue);
    expect(table.rows[0]).toEqual(['January 2025', '$42K']);
    expect(table.rows).toHaveLength(12);
  });

  it('flattens the hierarchy with parent references', () => {
    const table = structureTable(companyStructure);
    expect(table.rows).toHaveLength(13);
    expect(table.rows[0]).toEqual(['Company', '—', '3']);
    expect(table.rows[1]).toEqual(['Product', 'Company', '3']);
  });
});
