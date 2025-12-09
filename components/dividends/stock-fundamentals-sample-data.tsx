"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Search, TrendingUp, TrendingDown } from "lucide-react";
import {
  Line,
  LineChart,
  Bar,
  BarChart,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  Legend,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Portfolio } from "@/lib/sample-data/portfolio-data";

// Sample data - will be replaced with database data later
const sampleData = {
  ticker: "AAPL",
  companyName: "Apple Inc.",
  financials: [
    {
      year: 2024,
      revenue: 385700000000,
      costOfRevenue: 211190000000,
      grossProfit: 174510000000,
      grossProfitRatio: 0.4524,
      netIncome: 99800000000,
      netIncomeRatio: 0.2588,
      eps: 6.42,
    },
    {
      year: 2023,
      revenue: 383290000000,
      costOfRevenue: 214130000000,
      grossProfit: 169160000000,
      grossProfitRatio: 0.4412,
      netIncome: 96990000000,
      netIncomeRatio: 0.253,
      eps: 6.16,
    },
    {
      year: 2022,
      revenue: 394330000000,
      costOfRevenue: 223550000000,
      grossProfit: 170780000000,
      grossProfitRatio: 0.4331,
      netIncome: 99800000000,
      netIncomeRatio: 0.2531,
      eps: 6.15,
    },
    {
      year: 2021,
      revenue: 365820000000,
      costOfRevenue: 212980000000,
      grossProfit: 152840000000,
      grossProfitRatio: 0.4178,
      netIncome: 94680000000,
      netIncomeRatio: 0.2588,
      eps: 5.67,
    },
    {
      year: 2020,
      revenue: 274510000000,
      costOfRevenue: 169560000000,
      grossProfit: 104950000000,
      grossProfitRatio: 0.3823,
      netIncome: 57410000000,
      netIncomeRatio: 0.2091,
      eps: 3.31,
    },
    {
      year: 2019,
      revenue: 260170000000,
      costOfRevenue: 161780000000,
      grossProfit: 98390000000,
      grossProfitRatio: 0.3782,
      netIncome: 55260000000,
      netIncomeRatio: 0.2124,
      eps: 2.99,
    },
    {
      year: 2018,
      revenue: 265600000000,
      costOfRevenue: 163760000000,
      grossProfit: 101840000000,
      grossProfitRatio: 0.3834,
      netIncome: 59530000000,
      netIncomeRatio: 0.2241,
      eps: 3.0,
    },
    {
      year: 2017,
      revenue: 229230000000,
      costOfRevenue: 141050000000,
      grossProfit: 88180000000,
      grossProfitRatio: 0.3847,
      netIncome: 48350000000,
      netIncomeRatio: 0.2109,
      eps: 2.32,
    },
    {
      year: 2016,
      revenue: 215640000000,
      costOfRevenue: 131380000000,
      grossProfit: 84260000000,
      grossProfitRatio: 0.3908,
      netIncome: 45690000000,
      netIncomeRatio: 0.2119,
      eps: 2.09,
    },
    {
      year: 2015,
      revenue: 233720000000,
      costOfRevenue: 140090000000,
      grossProfit: 93630000000,
      grossProfitRatio: 0.4005,
      netIncome: 53390000000,
      netIncomeRatio: 0.2284,
      eps: 2.31,
    },
  ].reverse(), // Display oldest to newest
};

// Calculate CAGR
const calculateCAGR = (startValue: number, endValue: number, years: number) => {
  return ((Math.pow(endValue / startValue, 1 / years) - 1) * 100).toFixed(2);
};

export function StockFundamentals({ portfolio }: { portfolio: Portfolio }) {
  const [ticker, setTicker] = useState("");
  const [showData, setShowData] = useState(false);
  const [data, setData] = useState(sampleData);

  const handleSearch = () => {
    // For now, always show sample data. Later this will fetch from database
    setShowData(true);
    setData(sampleData);
  };

  // Calculate metrics
  const reversedFinancials = [...data.financials].reverse(); // Most recent first for calculations
  const revenue5YrCAGR = calculateCAGR(
    data.financials[data.financials.length - 6].revenue,
    reversedFinancials[0].revenue,
    5
  );
  const revenue10YrCAGR = calculateCAGR(
    data.financials[0].revenue,
    reversedFinancials[0].revenue,
    9
  );
  const netIncome5YrCAGR = calculateCAGR(
    data.financials[data.financials.length - 6].netIncome,
    reversedFinancials[0].netIncome,
    5
  );
  const netIncome10YrCAGR = calculateCAGR(
    data.financials[0].netIncome,
    reversedFinancials[0].netIncome,
    9
  );

  const lastYearGPR = (reversedFinancials[0].grossProfitRatio * 100).toFixed(2);
  const avg5YrGPR = (
    (reversedFinancials
      .slice(0, 5)
      .reduce((sum, year) => sum + year.grossProfitRatio, 0) /
      5) *
    100
  ).toFixed(2);
  const avg10YrGPR = (
    (reversedFinancials.reduce((sum, year) => sum + year.grossProfitRatio, 0) /
      10) *
    100
  ).toFixed(2);

  // Format chart data
  const revenueChartData = data.financials.map((year) => ({
    year: year.year,
    revenue: year.revenue / 1000000000,
    netIncome: year.netIncome / 1000000000,
  }));

  const profitabilityChartData = data.financials.map((year) => ({
    year: year.year,
    grossProfitRatio: (year.grossProfitRatio * 100).toFixed(1),
    netIncomeRatio: (year.netIncomeRatio * 100).toFixed(1),
  }));

  const epsChartData = data.financials.map((year) => ({
    year: year.year,
    eps: year.eps,
  }));

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(value);
  };

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Stock Fundamentals Analysis</CardTitle>
          <CardDescription>
            Enter a stock ticker to view detailed financial metrics and
            historical performance
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3 max-w-md">
            <div className="flex-1">
              <Label htmlFor="ticker" className="sr-only">
                Stock Ticker
              </Label>
              <Input
                id="ticker"
                placeholder="Enter ticker (e.g., AAPL)"
                value={ticker}
                onChange={(e) => setTicker(e.target.value.toUpperCase())}
                onKeyDown={(e) => e.key === "Enter" && handleSearch()}
              />
            </div>
            <Button onClick={handleSearch}>
              <Search className="h-4 w-4 mr-2" />
              Analyze
            </Button>
          </div>
        </CardContent>
      </Card>

      {showData && (
        <>
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-3xl font-bold text-balance">
                {data.companyName}
              </h2>
              <p className="text-muted-foreground">{data.ticker}</p>
            </div>
          </div>

          {/* Key Metrics */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>5-Year Revenue CAGR</CardDescription>
                <CardTitle className="text-3xl flex items-center gap-2">
                  {revenue5YrCAGR}%
                  {Number.parseFloat(revenue5YrCAGR) > 0 ? (
                    <TrendingUp className="h-5 w-5 text-green-500" />
                  ) : (
                    <TrendingDown className="h-5 w-5 text-red-500" />
                  )}
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardDescription>10-Year Revenue CAGR</CardDescription>
                <CardTitle className="text-3xl flex items-center gap-2">
                  {revenue10YrCAGR}%
                  {Number.parseFloat(revenue10YrCAGR) > 0 ? (
                    <TrendingUp className="h-5 w-5 text-green-500" />
                  ) : (
                    <TrendingDown className="h-5 w-5 text-red-500" />
                  )}
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardDescription>5-Year Net Income CAGR</CardDescription>
                <CardTitle className="text-3xl flex items-center gap-2">
                  {netIncome5YrCAGR}%
                  {Number.parseFloat(netIncome5YrCAGR) > 0 ? (
                    <TrendingUp className="h-5 w-5 text-green-500" />
                  ) : (
                    <TrendingDown className="h-5 w-5 text-red-500" />
                  )}
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardDescription>10-Year Net Income CAGR</CardDescription>
                <CardTitle className="text-3xl flex items-center gap-2">
                  {netIncome10YrCAGR}%
                  {Number.parseFloat(netIncome10YrCAGR) > 0 ? (
                    <TrendingUp className="h-5 w-5 text-green-500" />
                  ) : (
                    <TrendingDown className="h-5 w-5 text-red-500" />
                  )}
                </CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardDescription>Last Year Gross Profit Ratio</CardDescription>
                <CardTitle className="text-3xl">{lastYearGPR}%</CardTitle>
              </CardHeader>
            </Card>

            <Card>
              <CardHeader className="pb-3">
                <CardDescription>5-Year Avg Gross Profit Ratio</CardDescription>
                <CardTitle className="text-3xl">{avg5YrGPR}%</CardTitle>
              </CardHeader>
            </Card>
          </div>

          <Card>
            <CardHeader className="pb-3">
              <CardDescription>10-Year Avg Gross Profit Ratio</CardDescription>
              <CardTitle className="text-3xl">{avg10YrGPR}%</CardTitle>
            </CardHeader>
          </Card>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Revenue & Net Income Trend</CardTitle>
                <CardDescription>
                  10-year historical performance (in billions)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    revenue: {
                      label: "Revenue",
                      color: "hsl(var(--chart-1))",
                    },
                    netIncome: {
                      label: "Net Income",
                      color: "hsl(var(--chart-2))",
                    },
                  }}
                  className="h-[300px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={revenueChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="revenue"
                        stroke="var(--color-revenue)"
                        strokeWidth={2}
                        name="Revenue ($B)"
                      />
                      <Line
                        type="monotone"
                        dataKey="netIncome"
                        stroke="var(--color-netIncome)"
                        strokeWidth={2}
                        name="Net Income ($B)"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Profitability Ratios</CardTitle>
                <CardDescription>
                  Gross profit and net income margins over time
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    grossProfitRatio: {
                      label: "Gross Profit Ratio",
                      color: "hsl(var(--chart-3))",
                    },
                    netIncomeRatio: {
                      label: "Net Income Ratio",
                      color: "hsl(var(--chart-4))",
                    },
                  }}
                  className="h-[300px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={profitabilityChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Legend />
                      <Line
                        type="monotone"
                        dataKey="grossProfitRatio"
                        stroke="var(--color-grossProfitRatio)"
                        strokeWidth={2}
                        name="Gross Profit %"
                      />
                      <Line
                        type="monotone"
                        dataKey="netIncomeRatio"
                        stroke="var(--color-netIncomeRatio)"
                        strokeWidth={2}
                        name="Net Income %"
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Earnings Per Share (EPS) Growth</CardTitle>
                <CardDescription>10-year EPS trend</CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    eps: {
                      label: "EPS",
                      color: "hsl(var(--chart-5))",
                    },
                  }}
                  className="h-[300px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={epsChartData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="year" />
                      <YAxis />
                      <ChartTooltip content={<ChartTooltipContent />} />
                      <Bar
                        dataKey="eps"
                        fill="var(--color-eps)"
                        name="EPS ($)"
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>
          </div>

          {/* Financial Table */}
          <Card>
            <CardHeader>
              <CardTitle>Historical Financials</CardTitle>
              <CardDescription>Detailed year-by-year breakdown</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Year</TableHead>
                      <TableHead className="text-right">Revenue</TableHead>
                      <TableHead className="text-right">
                        Cost of Revenue
                      </TableHead>
                      <TableHead className="text-right">Gross Profit</TableHead>
                      <TableHead className="text-right">
                        Gross Profit %
                      </TableHead>
                      <TableHead className="text-right">Net Income</TableHead>
                      <TableHead className="text-right">Net Income %</TableHead>
                      <TableHead className="text-right">EPS</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...data.financials].reverse().map((year) => (
                      <TableRow key={year.year}>
                        <TableCell className="font-medium">
                          {year.year}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(year.revenue)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(year.costOfRevenue)}
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(year.grossProfit)}
                        </TableCell>
                        <TableCell className="text-right">
                          {(year.grossProfitRatio * 100).toFixed(2)}%
                        </TableCell>
                        <TableCell className="text-right">
                          {formatCurrency(year.netIncome)}
                        </TableCell>
                        <TableCell className="text-right">
                          {(year.netIncomeRatio * 100).toFixed(2)}%
                        </TableCell>
                        <TableCell className="text-right">
                          ${year.eps.toFixed(2)}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}
