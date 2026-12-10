/** Line chart: one record per reporting month. */
export interface RevenuePoint {
  /** First day of the reporting month, `YYYY-MM-DD`. */
  readonly date: string;
  /** Monthly revenue in USD thousands. */
  readonly revenue: number;
}

/** Bar chart: units sold per product category. */
export interface SalesRecord {
  readonly category: string;
  readonly sales: number;
}

/** Donut chart: share points per traffic channel (values sum to 100). */
export interface TrafficSource {
  readonly category: string;
  readonly value: number;
}

/** Tidy tree: a node in the company hierarchy. Nodes without children are leaves. */
export interface OrgNode {
  readonly name: string;
  readonly children?: readonly OrgNode[];
}

/** Scatter plot: one advertising campaign. Spend and revenue are in USD thousands. */
export interface CampaignRecord {
  readonly id: string;
  readonly adSpend: number;
  readonly revenue: number;
  readonly channel: string;
}
