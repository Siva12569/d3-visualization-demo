import type {
  CampaignRecord,
  OrgNode,
  RevenuePoint,
  SalesRecord,
  TrafficSource,
} from '../types/chart-data';
import adSpendRevenueJson from './ad-spend-revenue.json';
import companyStructureJson from './company-structure.json';
import monthlyRevenueJson from './monthly-revenue.json';
import salesByCategoryJson from './sales-by-category.json';
import trafficSourcesJson from './traffic-sources.json';

// The JSON files are the source of truth. Assigning them to explicit types makes the
// compiler verify that each dataset matches the shape the charts expect.
export const monthlyRevenue: readonly RevenuePoint[] = monthlyRevenueJson;
export const salesByCategory: readonly SalesRecord[] = salesByCategoryJson;
export const trafficSources: readonly TrafficSource[] = trafficSourcesJson;
export const companyStructure: OrgNode = companyStructureJson;
export const adSpendRevenue: readonly CampaignRecord[] = adSpendRevenueJson;
