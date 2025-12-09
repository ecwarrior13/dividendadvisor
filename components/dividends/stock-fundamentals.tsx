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
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Search,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Percent,
  Calendar,
  Building2,
  AlertCircle,
} from "lucide-react";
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
import { useStockFundamentals } from "@/lib/hooks/useStockFundamentals";
import type { UIPortfolio } from "@/lib/types/database";

// ==========================================
// Helper Components
// ==========================================

function MetricCard({
  label,
  value,
  suffix = "%",
  showTrend = true,
  description,
}: {
  label: string;
  value: number | null;
  suffix?: string;
  showTrend?: boolean;
  description?: string;
}) {
  const displayValue = value !== null ? value.toFixed(2) : "N/A";
  const isPositive = value !== null && value > 0;
  const isNegative = value !== null && value < 0;

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardDescription>{label}</CardDescription>
        <CardTitle className="text-3xl flex items-center gap-2">
          {value !== null ? `${displayValue}${suffix}` : "N/A"}
          {showTrend &&
            value !== null &&
            (isPositive ? (
              <TrendingUp className="h-5 w-5 text-green-500" />
            ) : isNegative ? (
              <TrendingDown className="h-5 w-5 text-red-500" />
            ) : null)}
        </CardTitle>
        {description && (
          <p className="text-xs text-muted-foreground mt-1">{description}</p>
        )}
      </CardHeader>
    </Card>
  );
}

function LoadingSkeleton() {
  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {[...Array(6)].map((_, i) => (
          <Skeleton key={i} className="h-24 w-full" />
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-[350px] w-full" />
        <Skeleton className="h-[350px] w-full" />
      </div>
      <Skeleton className="h-[400px] w-full" />
    </div>
  );
}

// ==========================================
// Main Component
// ==========================================

export function StockFundamentals({ portfolio }: { portfolio: UIPortfolio }) {
  const [ticker, setTicker] = useState("");
  const { data, loading, error, fetchFundamentals, clearData } =
    useStockFundamentals();

  const handleSearch = () => {
    if (ticker.trim()) {
      fetchFundamentals(ticker);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const handleClear = () => {
    setTicker("");
    clearData();
  };

  // Format helpers
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: "compact",
      maximumFractionDigits: 2,
    }).format(value);
  };

  const formatLargeCurrency = (value: number | null) => {
    if (value === null) return "N/A";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);
  };

  // Chart data transformations
  const revenueChartData =
    data?.financials.map((year) => ({
      year: year.year,
      revenue: year.revenue / 1_000_000_000,
      netIncome: year.netIncome / 1_000_000_000,
    })) || [];

  const profitabilityChartData =
    data?.financials.map((year) => ({
      year: year.year,
      grossProfitRatio: (year.grossProfitRatio * 100).toFixed(1),
      netIncomeRatio: (year.netIncomeRatio * 100).toFixed(1),
    })) || [];

  const epsChartData =
    data?.earnings.map((year) => ({
      year: year.year,
      eps: year.eps,
    })) || [];

  return (
    <div className="space-y-6">
      {/* Search Section */}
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
                placeholder="Enter ticker (e.g., AAPL, JNJ, O)"
                value={ticker}
                onChange={(e) => setTicker(e.target.value.toUpperCase())}
                onKeyDown={handleKeyDown}
                disabled={loading}
              />
            </div>
            <Button onClick={handleSearch} disabled={loading || !ticker.trim()}>
              <Search className="h-4 w-4 mr-2" />
              {loading ? "Loading..." : "Analyze"}
            </Button>
            {data && (
              <Button variant="outline" onClick={handleClear}>
                Clear
              </Button>
            )}
          </div>

          {/* Quick Access - Portfolio Holdings */}
          {portfolio.holdings.length > 0 && !data && (
            <div className="mt-4">
              <p className="text-sm text-muted-foreground mb-2">
                Quick access - your holdings:
              </p>
              <div className="flex flex-wrap gap-2">
                {portfolio.holdings.slice(0, 8).map((holding) => (
                  <Button
                    key={holding.symbol}
                    variant="outline"
                    size="sm"
                    onClick={() => {
                      setTicker(holding.symbol);
                      fetchFundamentals(holding.symbol);
                    }}
                  >
                    {holding.symbol}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Error State */}
      {error && (
        <Card className="border-destructive">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-destructive">
              <AlertCircle className="h-5 w-5" />
              <span>{error}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Loading State */}
      {loading && <LoadingSkeleton />}

      {/* Data Display */}
      {data && !loading && (
        <>
          {/* Company Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold">{data.companyName}</h2>
              <div className="flex items-center gap-3 mt-1">
                <span className="text-lg text-muted-foreground">
                  {data.ticker}
                </span>
                {data.sector && (
                  <Badge
                    variant="secondary"
                    className="flex items-center gap-1"
                  >
                    <Building2 className="h-3 w-3" />
                    {data.sector}
                  </Badge>
                )}
              </div>
            </div>
            <div className="flex gap-4">
              {data.currentPrice && (
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Current Price</p>
                  <p className="text-2xl font-bold">
                    ${data.currentPrice.toFixed(2)}
                  </p>
                </div>
              )}
              {data.marketCap && (
                <div className="text-right">
                  <p className="text-sm text-muted-foreground">Market Cap</p>
                  <p className="text-2xl font-bold">
                    {formatLargeCurrency(data.marketCap)}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Dividend Metrics Section */}
          {(data.dividendMetrics.dividendPerShare ||
            data.dividendMetrics.currentYield) && (
            <Card className="bg-green-50 dark:bg-green-950/20 border-green-200 dark:border-green-900">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-green-700 dark:text-green-400">
                  <DollarSign className="h-5 w-5" />
                  Dividend Metrics
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">Yield</p>
                    <p className="text-xl font-bold text-green-600">
                      {data.dividendMetrics.currentYield?.toFixed(2) || "N/A"}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Annual Dividend
                    </p>
                    <p className="text-xl font-bold">
                      $
                      {data.dividendMetrics.dividendPerShare?.toFixed(2) ||
                        "N/A"}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Payout Ratio
                    </p>
                    <p className="text-xl font-bold">
                      {data.dividendMetrics.payoutRatio?.toFixed(1) || "N/A"}%
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">5-Yr Growth</p>
                    <p
                      className={`text-xl font-bold ${
                        data.dividendMetrics.fiveYearGrowthRate &&
                        data.dividendMetrics.fiveYearGrowthRate > 0
                          ? "text-green-600"
                          : ""
                      }`}
                    >
                      {data.dividendMetrics.fiveYearGrowthRate?.toFixed(1) ||
                        "N/A"}
                      %
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Frequency</p>
                    <p className="text-xl font-bold flex items-center gap-1">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      {data.dividendMetrics.frequency}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Growth Metrics Grid */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <MetricCard
              label="5-Year Revenue CAGR"
              value={data.metrics.revenue5YrCAGR}
              description="Compound annual growth rate"
            />
            <MetricCard
              label="10-Year Revenue CAGR"
              value={data.metrics.revenue10YrCAGR}
            />
            <MetricCard
              label="5-Year Net Income CAGR"
              value={data.metrics.netIncome5YrCAGR}
            />
            <MetricCard
              label="10-Year Net Income CAGR"
              value={data.metrics.netIncome10YrCAGR}
            />
            <MetricCard
              label="Last Year Gross Margin"
              value={data.metrics.lastYearGPR}
              showTrend={false}
            />
            <MetricCard
              label="5-Year Avg Gross Margin"
              value={data.metrics.avg5YrGPR}
              showTrend={false}
            />
          </div>

          {/* Additional Metrics Row */}
          <div className="grid gap-4 md:grid-cols-3">
            <MetricCard
              label="10-Year Avg Gross Margin"
              value={data.metrics.avg10YrGPR}
              showTrend={false}
            />
            <MetricCard
              label="5-Year EPS CAGR"
              value={data.metrics.eps5YrCAGR}
            />
            <Card>
              <CardHeader className="pb-3">
                <CardDescription>P/E Ratio</CardDescription>
                <CardTitle className="text-3xl">
                  {data.peRatio?.toFixed(2) || "N/A"}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Revenue & Net Income Chart */}
            <Card>
              <CardHeader>
                <CardTitle>Revenue & Net Income Trend</CardTitle>
                <CardDescription>
                  Historical performance (in billions USD)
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
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="netIncome"
                        stroke="var(--color-netIncome)"
                        strokeWidth={2}
                        name="Net Income ($B)"
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            {/* Profitability Ratios Chart */}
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
                      label: "Gross Margin",
                      color: "hsl(var(--chart-3))",
                    },
                    netIncomeRatio: {
                      label: "Net Margin",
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
                        name="Gross Margin %"
                        dot={{ r: 4 }}
                      />
                      <Line
                        type="monotone"
                        dataKey="netIncomeRatio"
                        stroke="var(--color-netIncomeRatio)"
                        strokeWidth={2}
                        name="Net Margin %"
                        dot={{ r: 4 }}
                      />
                    </LineChart>
                  </ResponsiveContainer>
                </ChartContainer>
              </CardContent>
            </Card>

            {/* EPS Chart - Full Width */}
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>Earnings Per Share (EPS) Growth</CardTitle>
                <CardDescription>
                  {data.earnings.length}-year EPS trend
                </CardDescription>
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
                        radius={[4, 4, 0, 0]}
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
              <CardDescription>
                Detailed year-by-year breakdown ({data.financials.length} years
                of data)
              </CardDescription>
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
                      <TableHead className="text-right">Gross Margin</TableHead>
                      <TableHead className="text-right">Net Income</TableHead>
                      <TableHead className="text-right">Net Margin</TableHead>
                      <TableHead className="text-right">EPS</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {[...data.financials].reverse().map((year, index) => {
                      const eps = data.earnings.find(
                        (e) => e.year === year.year
                      )?.eps;
                      return (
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
                            {eps !== undefined ? `$${eps.toFixed(2)}` : "N/A"}
                          </TableCell>
                        </TableRow>
                      );
                    })}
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
