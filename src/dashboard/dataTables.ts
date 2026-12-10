import {
  formatInteger,
  formatMonthYear,
  formatUsdThousands,
  parseIsoDate,
} from '../charts/shared/format';
import type { DataTableSpec } from '../components/ChartCard';
import type {
  CampaignRecord,
  OrgNode,
  RevenuePoint,
  SalesRecord,
  TrafficSource,
} from '../types/chart-data';

/** Builders for each chart's "View data table" panel. */

export function revenueTable(data: readonly RevenuePoint[]): DataTableSpec {
  return {
    caption: 'Monthly revenue',
    columns: ['Month', 'Revenue'],
    rows: data.map((d) => {
      const date = parseIsoDate(d.date);
      return [date ? formatMonthYear(date) : d.date, formatUsdThousands(d.revenue)];
    }),
  };
}

export function salesTable(data: readonly SalesRecord[]): DataTableSpec {
  return {
    caption: 'Units sold by product category',
    columns: ['Category', 'Units sold'],
    rows: data.map((d) => [d.category, formatInteger(d.sales)]),
  };
}

export function trafficTable(data: readonly TrafficSource[]): DataTableSpec {
  return {
    caption: 'Website traffic share by source',
    columns: ['Source', 'Share points'],
    rows: data.map((d) => [d.category, formatInteger(d.value)]),
  };
}

export function structureTable(root: OrgNode): DataTableSpec {
  const rows: string[][] = [];
  const visit = (node: OrgNode, parent: string | null) => {
    rows.push([node.name, parent ?? '—', String(node.children?.length ?? 0)]);
    node.children?.forEach((child) => {
      visit(child, node.name);
    });
  };
  visit(root, null);
  return {
    caption: 'Company structure',
    columns: ['Unit', 'Reports to', 'Direct children'],
    rows,
  };
}

export function campaignTable(data: readonly CampaignRecord[]): DataTableSpec {
  return {
    caption: 'Advertising spend and revenue by campaign',
    columns: ['Campaign', 'Channel', 'Ad spend', 'Revenue'],
    rows: data.map((d) => [
      d.id,
      d.channel,
      formatUsdThousands(d.adSpend),
      formatUsdThousands(d.revenue),
    ]),
  };
}
