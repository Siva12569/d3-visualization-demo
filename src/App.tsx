import { BarChart, DonutChart, LineChart, ScatterPlot, TidyTree } from './charts';
import { ChartCard } from './components/ChartCard';
import {
  campaignTable,
  revenueTable,
  salesTable,
  structureTable,
  trafficTable,
} from './dashboard/dataTables';
import {
  adSpendRevenue,
  companyStructure,
  monthlyRevenue,
  salesByCategory,
  trafficSources,
} from './data';

// Datasets are static, so the tables are built once at module load, not on every render.
const tables = {
  revenue: revenueTable(monthlyRevenue),
  sales: salesTable(salesByCategory),
  traffic: trafficTable(trafficSources),
  structure: structureTable(companyStructure),
  campaigns: campaignTable(adSpendRevenue),
};

export function App() {
  return (
    <div className="min-h-screen">
      <a
        href="#dashboard"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-20 focus:rounded-md focus:bg-white focus:px-3 focus:py-2 focus:text-sm focus:shadow"
      >
        Skip to charts
      </a>

      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
          <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
            React + D3.js
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Business performance dashboard
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Five interactive charts rendered from JSON datasets. Hover, or use Tab and Enter, to
            explore values. Revenue and spend are in USD thousands.
          </p>
        </div>
      </header>

      <main
        id="dashboard"
        className="mx-auto grid max-w-7xl grid-cols-1 gap-6 px-4 py-6 sm:px-6 lg:grid-cols-2 lg:px-8 lg:py-8"
      >
        <ChartCard
          title="Monthly revenue, 2025"
          description="Revenue grew from $42K in January to $91K in December."
          table={tables.revenue}
        >
          <LineChart
            data={monthlyRevenue}
            label="Line chart: monthly revenue in 2025"
            xTitle="Month (2025)"
            yTitle="Revenue (USD thousands)"
          />
        </ChartCard>

        <ChartCard
          title="Advertising spend vs. revenue"
          description="Each point is one campaign; colour and shape show its acquisition channel."
          table={tables.campaigns}
        >
          <ScatterPlot
            data={adSpendRevenue}
            label="Scatter plot: advertising spend against revenue by campaign"
            legendTitle="Acquisition channels"
            xTitle="Advertising spend (USD thousands)"
            yTitle="Revenue (USD thousands)"
          />
        </ChartCard>

        <ChartCard
          className="lg:col-span-2"
          title="Sales by product category"
          description="Units sold in the reporting period across twelve product categories."
          table={tables.sales}
        >
          <BarChart
            data={salesByCategory}
            label="Bar chart: units sold by product category"
            xTitle="Product category"
            yTitle="Units sold"
          />
        </ChartCard>

        <ChartCard
          title="Website traffic sources"
          description="Share of website traffic by acquisition channel. Values total 100."
          table={tables.traffic}
        >
          <DonutChart
            data={trafficSources}
            label="Donut chart: website traffic share by source"
            legendTitle="Traffic sources"
            valueUnit="share points"
          />
        </ChartCard>

        <ChartCard
          title="Company structure"
          description="Three departments with three teams each."
          table={tables.structure}
        >
          <TidyTree data={companyStructure} label="Tree diagram: company structure" />
        </ChartCard>
      </main>
    </div>
  );
}
