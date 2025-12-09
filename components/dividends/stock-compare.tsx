"use client";

import { useState, useEffect } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { X, TrendingUp, TrendingDown, Minus, Crown, Plus } from "lucide-react";
import { createClient } from "@/utils/supabase/client";
import {
  Bar,
  BarChart,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Legend,
  Cell,
} from "recharts";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@/components/ui/chart";

// ==========================================
// Types
// ==========================================

interface CompareStock {
  symbol: string;
  name: string;
  sector: string | null;
  currentPrice: number | null;
  marketCap: number | null;
  peRatio: number | null;
  priceToBook: number | null;
  dividendYield: number | null;
  dividendPerShare: number | null;
  payoutRatio: number | null;
  profitMargin: number | null;
  frequency: string;

  // Growth metrics
  revenue5YrCAGR: number | null;
  netIncome5YrCAGR: number | null;
  dividendGrowth5Yr: number | null;
}

interface StockCompareProps {
  symbols: string[];
  onRemoveSymbol?: (symbol: string) => void;
  onAddStock?: () => void;
  onSelectStock?: (symbol: string) => void;
}

// ==========================================
// Helper Functions
// ==========================================

function formatValue(
  value: number | null,
  type: "currency" | "percent" | "number" | "marketcap"
): string {
  if (value === null || value === undefined) return "N/A";

  switch (type) {
    case "currency":
      return `$${value.toFixed(2)}`;
    case "percent":
      return `${value.toFixed(2)}%`;
    case "marketcap":
      if (value >= 1_000_000_000_000)
        return `$${(value / 1_000_000_000_000).toFixed(1)}T`;
      if (value >= 1_000_000_000)
        return `$${(value / 1_000_000_000).toFixed(1)}B`;
      if (value >= 1_000_000) return `$${(value / 1_000_000).toFixed(0)}M`;
      return `$${value.toLocaleString()}`;
    case "number":
    default:
      return value.toFixed(2);
  }
}

function getBestValue(
  stocks: CompareStock[],
  key: keyof CompareStock,
  higher: boolean = true
): string | null {
  const values = stocks
    .map((s) => ({ symbol: s.symbol, value: s[key] as number | null }))
    .filter((v) => v.value !== null);

  if (values.length === 0) return null;

  const best = higher
    ? values.reduce((a, b) => (a.value! > b.value! ? a : b))
    : values.reduce((a, b) => (a.value! < b.value! ? a : b));

  return best.symbol;
}

function calculateCAGR(
  start: number | null,
  end: number | null,
  years: number
): number | null {
  if (!start || !end || start <= 0 || end <= 0 || years <= 0) return null;
  return (Math.pow(end / start, 1 / years) - 1) * 100;
}

// ==========================================
// Comparison Row Component
// ==========================================

interface CompareRowProps {
  label: string;
  stocks: CompareStock[];
  dataKey: keyof CompareStock;
  format: "currency" | "percent" | "number" | "marketcap" | "text";
  higherIsBetter?: boolean;
  showTrend?: boolean;
}

function CompareRow({
  label,
  stocks,
  dataKey,
  format,
  higherIsBetter = true,
  showTrend = false,
}: CompareRowProps) {
  const bestSymbol =
    format !== "text" ? getBestValue(stocks, dataKey, higherIsBetter) : null;

  return (
    <TableRow>
      <TableCell className="font-medium bg-muted/50">{label}</TableCell>
      {stocks.map((stock) => {
        const value = stock[dataKey];
        const isBest = stock.symbol === bestSymbol;
        const isPositive = typeof value === "number" && value > 0;
        const isNegative = typeof value === "number" && value < 0;

        let displayValue: string;
        if (format === "text") {
          displayValue = String(value || "N/A");
        } else {
          displayValue = formatValue(value as number | null, format);
        }

        return (
          <TableCell
            key={stock.symbol}
            className={`text-center ${
              isBest ? "bg-green-50 dark:bg-green-950/20" : ""
            }`}
          >
            <div className="flex items-center justify-center gap-1">
              {isBest && <Crown className="h-3 w-3 text-yellow-500" />}
              <span
                className={
                  showTrend
                    ? isPositive
                      ? "text-green-600"
                      : isNegative
                      ? "text-red-600"
                      : ""
                    : ""
                }
              >
                {displayValue}
              </span>
              {showTrend &&
                typeof value === "number" &&
                (isPositive ? (
                  <TrendingUp className="h-3 w-3 text-green-600" />
                ) : isNegative ? (
                  <TrendingDown className="h-3 w-3 text-red-600" />
                ) : (
                  <Minus className="h-3 w-3 text-muted-foreground" />
                ))}
            </div>
          </TableCell>
        );
      })}
    </TableRow>
  );
}

// ==========================================
// Main Component
// ==========================================

export function StockCompare({
  symbols,
  onRemoveSymbol,
  onAddStock,
  onSelectStock,
}: StockCompareProps) {
  const [stocks, setStocks] = useState<CompareStock[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (symbols.length === 0) {
      setStocks([]);
      setLoading(false);
      return;
    }

    const fetchStockData = async () => {
      setLoading(true);
      setError(null);

      try {
        const supabase = createClient();
        const upperSymbols = symbols.map((s) => s.toUpperCase());

        // Fetch all data in parallel
        const [
          metadataResult,
          pricesResult,
          freqResult,
          incomeResult,
          earningsResult,
          dividendsResult,
        ] = await Promise.all([
          supabase
            .from("alph_stock_metadata")
            .select("*")
            .in("symbol", upperSymbols),
          supabase
            .from("alpha_time_series_daily")
            .select("symbol, close")
            .in("symbol", upperSymbols)
            .order("date", { ascending: false }),
          supabase
            .from("dividend_frequency_cache")
            .select("symbol, frequency")
            .in("symbol", upperSymbols),
          supabase
            .from("alpha_income_statement")
            .select("symbol, fiscal_date_ending, total_revenue, net_income")
            .in("symbol", upperSymbols)
            .eq("report_type", "annual")
            .order("fiscal_date_ending", { ascending: false }),
          supabase
            .from("alpha_earnings")
            .select("symbol, fiscal_date_ending, reported_eps")
            .in("symbol", upperSymbols)
            .eq("report_type", "annual")
            .order("fiscal_date_ending", { ascending: false }),
          supabase
            .from("alpha_dividends")
            .select("symbol, ex_dividend_date, amount")
            .in("symbol", upperSymbols)
            .order("ex_dividend_date", { ascending: false }),
        ]);

        // Build lookup maps
        const metadataMap = new Map(
          metadataResult.data?.map((m) => [m.symbol, m]) || []
        );
        const freqMap = new Map(
          freqResult.data?.map((f) => [f.symbol, f.frequency]) || []
        );

        // Latest prices
        const priceMap = new Map<string, number>();
        pricesResult.data?.forEach((p) => {
          if (!priceMap.has(p.symbol)) {
            priceMap.set(p.symbol, p.close);
          }
        });

        // Group income statements by symbol
        const incomeBySymbol = new Map<string, any[]>();
        incomeResult.data?.forEach((i) => {
          if (!incomeBySymbol.has(i.symbol)) {
            incomeBySymbol.set(i.symbol, []);
          }
          incomeBySymbol.get(i.symbol)!.push(i);
        });

        // Group dividends by symbol and calculate annual totals
        const dividendsBySymbol = new Map<string, Map<number, number>>();
        dividendsResult.data?.forEach((d) => {
          if (!dividendsBySymbol.has(d.symbol)) {
            dividendsBySymbol.set(d.symbol, new Map());
          }
          const year = new Date(d.ex_dividend_date).getFullYear();
          const yearMap = dividendsBySymbol.get(d.symbol)!;
          yearMap.set(year, (yearMap.get(year) || 0) + d.amount);
        });

        // Build comparison data
        const compareStocks: CompareStock[] = upperSymbols.map((symbol) => {
          const meta = metadataMap.get(symbol);
          const incomes = incomeBySymbol.get(symbol) || [];
          const divYears = dividendsBySymbol.get(symbol);

          // Calculate 5-year CAGR for revenue and net income
          let revenue5YrCAGR: number | null = null;
          let netIncome5YrCAGR: number | null = null;

          if (incomes.length >= 6) {
            revenue5YrCAGR = calculateCAGR(
              incomes[5]?.total_revenue,
              incomes[0]?.total_revenue,
              5
            );
            netIncome5YrCAGR = calculateCAGR(
              incomes[5]?.net_income,
              incomes[0]?.net_income,
              5
            );
          }

          // Calculate 5-year dividend CAGR
          let dividendGrowth5Yr: number | null = null;
          if (divYears && divYears.size >= 6) {
            const years = Array.from(divYears.keys()).sort((a, b) => b - a);
            if (years.length >= 6) {
              dividendGrowth5Yr = calculateCAGR(
                divYears.get(years[5]) || 0,
                divYears.get(years[0]) || 0,
                5
              );
            }
          }

          // Calculate payout ratio
          const latestEPS = earningsResult.data?.find(
            (e) => e.symbol === symbol
          )?.reported_eps;
          let payoutRatio: number | null = null;
          if (latestEPS && meta?.dividend_per_share && latestEPS > 0) {
            payoutRatio = (meta.dividend_per_share / latestEPS) * 100;
          }

          return {
            symbol,
            name: meta?.name || symbol,
            sector: meta?.sector || null,
            currentPrice: priceMap.get(symbol) || null,
            marketCap: meta?.market_capitalization || null,
            peRatio: meta?.pe_ratio || null,
            priceToBook: meta?.price_to_book_ratio || null,
            dividendYield: meta?.dividend_yield
              ? meta.dividend_yield * 100
              : null,
            dividendPerShare: meta?.dividend_per_share || null,
            payoutRatio,
            profitMargin: meta?.profit_margin ? meta.profit_margin * 100 : null,
            frequency: freqMap.get(symbol) || "Unknown",
            revenue5YrCAGR,
            netIncome5YrCAGR,
            dividendGrowth5Yr,
          };
        });

        setStocks(compareStocks);
      } catch (err) {
        console.error("Compare error:", err);
        setError(err instanceof Error ? err.message : "Failed to fetch data");
      } finally {
        setLoading(false);
      }
    };

    fetchStockData();
  }, [symbols]);

  // Chart data for yield comparison
  const yieldChartData = stocks.map((s) => ({
    symbol: s.symbol,
    yield: s.dividendYield || 0,
  }));

  const COLORS = ["#e05090", "#60b0c0", "#f0c060", "#80c0b0", "#a070d0"];

  if (symbols.length === 0) {
    return (
      <Card>
        <CardContent className="py-12">
          <div className="text-center text-muted-foreground">
            <p className="mb-4">
              Select stocks from the screener to compare them side-by-side.
            </p>
            {onAddStock && (
              <Button onClick={onAddStock}>
                <Plus className="h-4 w-4 mr-2" />
                Add Stocks to Compare
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (loading) {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Comparing {symbols.length} Stocks</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {[...Array(8)].map((_, i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Card>
        <CardContent className="py-8">
          <div className="text-center text-destructive">{error}</div>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with stock badges */}
      <Card>
        <CardHeader>
          <CardTitle>Stock Comparison</CardTitle>
          <CardDescription>
            Comparing {stocks.length} dividend stocks side-by-side
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            {stocks.map((stock, index) => (
              <Badge
                key={stock.symbol}
                variant="secondary"
                className="text-sm py-1 px-3 cursor-pointer hover:bg-secondary/80"
                style={{
                  borderLeft: `3px solid ${COLORS[index % COLORS.length]}`,
                }}
                onClick={() => onSelectStock?.(stock.symbol)}
              >
                <span className="font-bold mr-2">{stock.symbol}</span>
                <span className="text-muted-foreground mr-2">{stock.name}</span>
                {onRemoveSymbol && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      onRemoveSymbol(stock.symbol);
                    }}
                    className="ml-1 hover:text-destructive"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </Badge>
            ))}
            {onAddStock && stocks.length < 5 && (
              <Button variant="outline" size="sm" onClick={onAddStock}>
                <Plus className="h-4 w-4 mr-1" />
                Add
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Yield Comparison Chart */}
      <Card>
        <CardHeader>
          <CardTitle>Dividend Yield Comparison</CardTitle>
        </CardHeader>
        <CardContent>
          <ChartContainer
            config={{
              yield: { label: "Dividend Yield", color: "hsl(var(--chart-1))" },
            }}
            className="h-[200px]"
          >
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={yieldChartData} layout="vertical">
                <XAxis type="number" tickFormatter={(v) => `${v}%`} />
                <YAxis type="category" dataKey="symbol" width={60} />
                <ChartTooltip
                  content={<ChartTooltipContent />}
                  formatter={(value: number) => [
                    `${value.toFixed(2)}%`,
                    "Yield",
                  ]}
                />
                <Bar dataKey="yield" radius={[0, 4, 4, 0]}>
                  {yieldChartData.map((_, index) => (
                    <Cell key={index} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </ChartContainer>
        </CardContent>
      </Card>

      {/* Comparison Table */}
      <Card>
        <CardHeader>
          <CardTitle>Detailed Comparison</CardTitle>
          <CardDescription>
            <Crown className="h-3 w-3 inline text-yellow-500 mr-1" />
            indicates best value in each category
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="bg-muted/50">Metric</TableHead>
                  {stocks.map((stock, index) => (
                    <TableHead
                      key={stock.symbol}
                      className="text-center min-w-[120px]"
                      style={{
                        borderTop: `3px solid ${COLORS[index % COLORS.length]}`,
                      }}
                    >
                      <div className="font-bold">{stock.symbol}</div>
                      <div className="text-xs text-muted-foreground font-normal truncate max-w-[120px]">
                        {stock.name}
                      </div>
                    </TableHead>
                  ))}
                </TableRow>
              </TableHeader>
              <TableBody>
                {/* Basic Info */}
                <TableRow className="bg-muted/30">
                  <TableCell
                    colSpan={stocks.length + 1}
                    className="font-semibold"
                  >
                    Basic Information
                  </TableCell>
                </TableRow>
                <CompareRow
                  label="Sector"
                  stocks={stocks}
                  dataKey="sector"
                  format="text"
                />
                <CompareRow
                  label="Price"
                  stocks={stocks}
                  dataKey="currentPrice"
                  format="currency"
                  higherIsBetter={false}
                />
                <CompareRow
                  label="Market Cap"
                  stocks={stocks}
                  dataKey="marketCap"
                  format="marketcap"
                />

                {/* Dividend Metrics */}
                <TableRow className="bg-muted/30">
                  <TableCell
                    colSpan={stocks.length + 1}
                    className="font-semibold"
                  >
                    Dividend Metrics
                  </TableCell>
                </TableRow>
                <CompareRow
                  label="Dividend Yield"
                  stocks={stocks}
                  dataKey="dividendYield"
                  format="percent"
                />
                <CompareRow
                  label="Annual Dividend"
                  stocks={stocks}
                  dataKey="dividendPerShare"
                  format="currency"
                />
                <CompareRow
                  label="Payout Ratio"
                  stocks={stocks}
                  dataKey="payoutRatio"
                  format="percent"
                  higherIsBetter={false}
                />
                <CompareRow
                  label="Frequency"
                  stocks={stocks}
                  dataKey="frequency"
                  format="text"
                />
                <CompareRow
                  label="5-Yr Div Growth"
                  stocks={stocks}
                  dataKey="dividendGrowth5Yr"
                  format="percent"
                  showTrend
                />

                {/* Valuation */}
                <TableRow className="bg-muted/30">
                  <TableCell
                    colSpan={stocks.length + 1}
                    className="font-semibold"
                  >
                    Valuation
                  </TableCell>
                </TableRow>
                <CompareRow
                  label="P/E Ratio"
                  stocks={stocks}
                  dataKey="peRatio"
                  format="number"
                  higherIsBetter={false}
                />
                <CompareRow
                  label="P/B Ratio"
                  stocks={stocks}
                  dataKey="priceToBook"
                  format="number"
                  higherIsBetter={false}
                />

                {/* Growth */}
                <TableRow className="bg-muted/30">
                  <TableCell
                    colSpan={stocks.length + 1}
                    className="font-semibold"
                  >
                    Growth (5-Year CAGR)
                  </TableCell>
                </TableRow>
                <CompareRow
                  label="Revenue Growth"
                  stocks={stocks}
                  dataKey="revenue5YrCAGR"
                  format="percent"
                  showTrend
                />
                <CompareRow
                  label="Net Income Growth"
                  stocks={stocks}
                  dataKey="netIncome5YrCAGR"
                  format="percent"
                  showTrend
                />

                {/* Quality */}
                <TableRow className="bg-muted/30">
                  <TableCell
                    colSpan={stocks.length + 1}
                    className="font-semibold"
                  >
                    Quality
                  </TableCell>
                </TableRow>
                <CompareRow
                  label="Profit Margin"
                  stocks={stocks}
                  dataKey="profitMargin"
                  format="percent"
                />
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
