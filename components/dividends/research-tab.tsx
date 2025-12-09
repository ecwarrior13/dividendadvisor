"use client";

import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Search,
  GitCompareArrows,
  BarChart3,
  X,
  ChevronLeft,
} from "lucide-react";
import { StockScreener } from "@/components/dividends/stock-screener";
import { StockCompare } from "@/components/dividends/stock-compare";
import { StockFundamentals } from "@/components/dividends/stock-fundamentals";
import type { UIPortfolio } from "@/lib/types/database";

// ==========================================
// Types
// ==========================================

type ResearchView = "screener" | "compare" | "fundamentals";

interface ResearchTabProps {
  portfolio: UIPortfolio;
}

// ==========================================
// Main Component
// ==========================================

export function ResearchTab({ portfolio }: ResearchTabProps) {
  const [activeView, setActiveView] = useState<ResearchView>("screener");
  const [compareSymbols, setCompareSymbols] = useState<string[]>([]);
  const [selectedSymbol, setSelectedSymbol] = useState<string | null>(null);

  // Handle selecting a stock from screener to view fundamentals
  const handleSelectStock = (symbol: string) => {
    setSelectedSymbol(symbol);
    setActiveView("fundamentals");
  };

  // Handle adding stocks to compare
  const handleCompareStocks = (symbols: string[]) => {
    setCompareSymbols(symbols);
    setActiveView("compare");
  };

  // Handle removing a symbol from comparison
  const handleRemoveFromCompare = (symbol: string) => {
    setCompareSymbols((prev) => prev.filter((s) => s !== symbol));
  };

  // Handle adding more stocks to compare (go back to screener)
  const handleAddToCompare = () => {
    setActiveView("screener");
  };

  // Quick add to compare from any view
  const addToCompare = (symbol: string) => {
    if (!compareSymbols.includes(symbol) && compareSymbols.length < 5) {
      setCompareSymbols((prev) => [...prev, symbol]);
    }
  };

  // Go back to screener
  const handleBackToScreener = () => {
    setActiveView("screener");
    setSelectedSymbol(null);
  };

  return (
    <div className="space-y-4">
      {/* Navigation Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <Tabs
          value={activeView}
          onValueChange={(v) => setActiveView(v as ResearchView)}
        >
          <TabsList>
            <TabsTrigger value="screener" className="flex items-center gap-2">
              <Search className="h-4 w-4" />
              <span className="hidden sm:inline">Screener</span>
            </TabsTrigger>
            <TabsTrigger value="compare" className="flex items-center gap-2">
              <GitCompareArrows className="h-4 w-4" />
              <span className="hidden sm:inline">Compare</span>
              {compareSymbols.length > 0 && (
                <Badge variant="secondary" className="ml-1">
                  {compareSymbols.length}
                </Badge>
              )}
            </TabsTrigger>
            <TabsTrigger
              value="fundamentals"
              className="flex items-center gap-2"
            >
              <BarChart3 className="h-4 w-4" />
              <span className="hidden sm:inline">Fundamentals</span>
            </TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Compare Queue */}
        {compareSymbols.length > 0 && activeView !== "compare" && (
          <div className="flex items-center gap-2">
            <span className="text-sm text-muted-foreground">Compare:</span>
            <div className="flex gap-1">
              {compareSymbols.map((symbol) => (
                <Badge
                  key={symbol}
                  variant="outline"
                  className="flex items-center gap-1"
                >
                  {symbol}
                  <button
                    onClick={() => handleRemoveFromCompare(symbol)}
                    className="hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </Badge>
              ))}
            </div>
            <Button
              size="sm"
              variant="default"
              onClick={() => setActiveView("compare")}
            >
              Compare Now
            </Button>
          </div>
        )}
      </div>

      {/* Back Button for Fundamentals */}
      {activeView === "fundamentals" && selectedSymbol && (
        <Button
          variant="ghost"
          size="sm"
          onClick={handleBackToScreener}
          className="mb-2"
        >
          <ChevronLeft className="h-4 w-4 mr-1" />
          Back to Screener
        </Button>
      )}

      {/* Content */}
      {activeView === "screener" && (
        <StockScreener
          onSelectStock={handleSelectStock}
          onCompareStocks={handleCompareStocks}
        />
      )}

      {activeView === "compare" && (
        <StockCompare
          symbols={compareSymbols}
          onRemoveSymbol={handleRemoveFromCompare}
          onAddStock={handleAddToCompare}
          onSelectStock={handleSelectStock}
        />
      )}

      {activeView === "fundamentals" && (
        <div className="space-y-4">
          {/* Add to Compare Button */}
          {selectedSymbol &&
            !compareSymbols.includes(selectedSymbol) &&
            compareSymbols.length < 5 && (
              <Card>
                <CardContent className="py-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm text-muted-foreground">
                      Add {selectedSymbol} to comparison?
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => addToCompare(selectedSymbol)}
                    >
                      <GitCompareArrows className="h-4 w-4 mr-2" />
                      Add to Compare
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

          <StockFundamentalsWithSymbol
            portfolio={portfolio}
            initialSymbol={selectedSymbol}
            onSymbolChange={setSelectedSymbol}
          />
        </div>
      )}
    </div>
  );
}

// ==========================================
// Wrapper for StockFundamentals with pre-selected symbol
// ==========================================

interface StockFundamentalsWithSymbolProps {
  portfolio: UIPortfolio;
  initialSymbol: string | null;
  onSymbolChange: (symbol: string | null) => void;
}

function StockFundamentalsWithSymbol({
  portfolio,
  initialSymbol,
  onSymbolChange,
}: StockFundamentalsWithSymbolProps) {
  // This is a simple wrapper that can auto-fetch when initialSymbol is set
  // The actual StockFundamentals component handles its own state

  return (
    <StockFundamentalsEnhanced
      portfolio={portfolio}
      initialSymbol={initialSymbol}
      onSymbolChange={onSymbolChange}
    />
  );
}

// ==========================================
// Enhanced Stock Fundamentals (auto-loads symbol)
// ==========================================

import { useEffect } from "react";
import { useStockFundamentals } from "@/lib/hooks/useStockFundamentals";
import { CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Calendar,
  Building2,
  AlertCircle,
} from "lucide-react";
import {
  Line,
  LineChart,
  Bar,
  BarChart as RechartsBarChart,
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

interface EnhancedFundamentalsProps {
  portfolio: UIPortfolio;
  initialSymbol: string | null;
  onSymbolChange: (symbol: string | null) => void;
}

function StockFundamentalsEnhanced({
  portfolio,
  initialSymbol,
  onSymbolChange,
}: EnhancedFundamentalsProps) {
  const [ticker, setTicker] = useState(initialSymbol || "");
  const { data, loading, error, fetchFundamentals, clearData } =
    useStockFundamentals();

  // Auto-fetch when initialSymbol changes
  useEffect(() => {
    if (initialSymbol && initialSymbol !== data?.ticker) {
      setTicker(initialSymbol);
      fetchFundamentals(initialSymbol);
    }
  }, [initialSymbol]);

  const handleSearch = () => {
    if (ticker.trim()) {
      fetchFundamentals(ticker);
      onSymbolChange(ticker.toUpperCase());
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
    onSymbolChange(null);
  };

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

  // Chart data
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
            Enter a stock ticker to view detailed financial metrics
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

          {/* Quick Access */}
          {portfolio.holdings.length > 0 && !data && (
            <div className="mt-4">
              <p className="text-sm text-muted-foreground mb-2">
                Your holdings:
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
                      onSymbolChange(holding.symbol);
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
      {loading && (
        <div className="space-y-6">
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[...Array(6)].map((_, i) => (
              <Skeleton key={i} className="h-24 w-full" />
            ))}
          </div>
        </div>
      )}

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

          {/* Dividend Metrics */}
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

          {/* Growth Metrics */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            <MetricCard
              label="5-Year Revenue CAGR"
              value={data.metrics.revenue5YrCAGR}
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

          {/* Charts */}
          <div className="grid gap-6 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Revenue & Net Income</CardTitle>
                <CardDescription>
                  Historical performance (billions USD)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    revenue: { label: "Revenue", color: "hsl(var(--chart-1))" },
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

            <Card>
              <CardHeader>
                <CardTitle>Profitability Ratios</CardTitle>
                <CardDescription>Margins over time</CardDescription>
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

            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle>EPS Growth</CardTitle>
                <CardDescription>
                  {data.earnings.length}-year trend
                </CardDescription>
              </CardHeader>
              <CardContent>
                <ChartContainer
                  config={{
                    eps: { label: "EPS", color: "hsl(var(--chart-5))" },
                  }}
                  className="h-[300px]"
                >
                  <ResponsiveContainer width="100%" height="100%">
                    <RechartsBarChart data={epsChartData}>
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
                    </RechartsBarChart>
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
                {data.financials.length} years of data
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
                    {[...data.financials].reverse().map((year) => {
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

// ==========================================
// Metric Card Component
// ==========================================

function MetricCard({
  label,
  value,
  suffix = "%",
  showTrend = true,
}: {
  label: string;
  value: number | null;
  suffix?: string;
  showTrend?: boolean;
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
      </CardHeader>
    </Card>
  );
}
