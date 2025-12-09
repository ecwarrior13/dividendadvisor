"use client";

import { useState, useEffect, useMemo } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Slider } from "@/components/ui/slider";
import { Label } from "@/components/ui/label";
import {
  Search,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  Sparkles,
  XCircle,
  Calendar,
  DollarSign,
  Percent,
  BarChart3,
  SlidersHorizontal,
  RotateCcw,
  Crown,
  Award,
  Trophy,
  Medal,
  Calculator,
  PiggyBank,
  TrendingDown,
} from "lucide-react";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  ResponsiveContainer,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from "recharts";
import {
  useDividendPrediction,
  formatDividendFrequency,
  getPayoutRatioStatus,
  type DividendMetrics,
} from "@/lib/hooks/useDividendPrediction";

export function DividendPrediction() {
  const [tickerInput, setTickerInput] = useState("");
  const [activeTicker, setActiveTicker] = useState<string | null>(null);

  // Growth rate sliders (will be initialized from data)
  const [conservativeRate, setConservativeRate] = useState(2);
  const [moderateRate, setModerateRate] = useState(5);
  const [aggressiveRate, setAggressiveRate] = useState(8);

  // Investment calculator
  const [investmentAmount, setInvestmentAmount] = useState<string>("10000");

  const { data, loading, error } = useDividendPrediction(activeTicker);

  // Calculate dividend streak (consecutive years of increases)
  const dividendStreak = useMemo(() => {
    if (!data?.dividendHistory || data.dividendHistory.length < 2) {
      return { years: 0, badge: null, hasCut: false };
    }

    // Group dividends by year and calculate annual totals
    const dividendsByYear: Record<number, number> = {};
    data.dividendHistory.forEach((div) => {
      const year = new Date(div.ex_dividend_date).getFullYear();
      dividendsByYear[year] = (dividendsByYear[year] || 0) + div.amount;
    });

    const years = Object.keys(dividendsByYear)
      .map(Number)
      .sort((a, b) => b - a); // Sort descending (most recent first)

    if (years.length < 2) {
      return { years: 0, badge: null, hasCut: false };
    }

    let consecutiveYears = 0;
    let hasCut = false;

    // Count consecutive years of increases (comparing each year to the previous)
    for (let i = 0; i < years.length - 1; i++) {
      const currentYear = years[i];
      const previousYear = years[i + 1];

      // Only count if years are consecutive
      if (currentYear - previousYear !== 1) break;

      const currentAnnual = dividendsByYear[currentYear];
      const previousAnnual = dividendsByYear[previousYear];

      if (currentAnnual > previousAnnual) {
        consecutiveYears++;
      } else if (currentAnnual < previousAnnual) {
        hasCut = true;
        break;
      } else {
        // Flat - not an increase, break the streak
        break;
      }
    }

    // Determine badge
    let badge: { label: string; color: string; icon: typeof Crown } | null =
      null;
    if (consecutiveYears >= 50) {
      badge = { label: "Dividend King", color: "bg-yellow-500", icon: Crown };
    } else if (consecutiveYears >= 25) {
      badge = {
        label: "Dividend Aristocrat",
        color: "bg-purple-500",
        icon: Award,
      };
    } else if (consecutiveYears >= 10) {
      badge = {
        label: "Dividend Achiever",
        color: "bg-blue-500",
        icon: Trophy,
      };
    } else if (consecutiveYears >= 5) {
      badge = {
        label: "Dividend Contender",
        color: "bg-green-500",
        icon: Medal,
      };
    }

    return { years: consecutiveYears, badge, hasCut };
  }, [data]);

  // Prepare dividend history chart data
  const dividendChartData = useMemo(() => {
    if (!data?.dividendHistory || data.dividendHistory.length === 0) return [];

    // Group by year and calculate annual totals
    const annualData: Record<
      number,
      { total: number; count: number; dividends: number[] }
    > = {};

    data.dividendHistory.forEach((div) => {
      const year = new Date(div.ex_dividend_date).getFullYear();
      if (!annualData[year]) {
        annualData[year] = { total: 0, count: 0, dividends: [] };
      }
      annualData[year].total += div.amount;
      annualData[year].count++;
      annualData[year].dividends.push(div.amount);
    });

    // Convert to array and sort by year
    return Object.entries(annualData)
      .map(([year, data]) => ({
        year: parseInt(year),
        annual: parseFloat(data.total.toFixed(4)),
        count: data.count,
        avgPerPayment: parseFloat((data.total / data.count).toFixed(4)),
      }))
      .sort((a, b) => a.year - b.year)
      .slice(-15); // Last 15 years max
  }, [data]);

  // Investment income calculations
  const investmentCalc = useMemo(() => {
    const amount = parseFloat(investmentAmount) || 0;
    if (!data?.currentPrice || !data?.annualDividend || amount <= 0) {
      return null;
    }

    const shares = amount / data.currentPrice;
    const annualIncome = shares * data.annualDividend;
    const monthlyIncome = annualIncome / 12;
    const currentYield = data.currentYield ?? 0;

    // Project yield on cost for 5 and 10 years
    const growthRate = moderateRate / 100;
    const year5Dividend = data.annualDividend * Math.pow(1 + growthRate, 5);
    const year10Dividend = data.annualDividend * Math.pow(1 + growthRate, 10);

    const year5Income = shares * year5Dividend;
    const year10Income = shares * year10Dividend;

    // Yield on cost = annual dividend at that time / original purchase price per share
    const costPerShare = data.currentPrice;
    const year5YieldOnCost = (year5Dividend / costPerShare) * 100;
    const year10YieldOnCost = (year10Dividend / costPerShare) * 100;

    return {
      shares,
      annualIncome,
      monthlyIncome,
      currentYield,
      year5Income,
      year10Income,
      year5YieldOnCost,
      year10YieldOnCost,
    };
  }, [data, investmentAmount, moderateRate]);

  // Update slider defaults when data loads
  useEffect(() => {
    if (data) {
      // Set defaults based on historical data
      const oneYr = data.dividendGrowth.oneYear;
      const threeYr = data.dividendGrowth.threeYear;
      const fiveYr = data.dividendGrowth.fiveYear;

      // Conservative: half of 5-year rate or 2%
      setConservativeRate(fiveYr !== null ? Math.max(0, fiveYr / 2) : 2);

      // Moderate: 5-year rate or 5%
      setModerateRate(fiveYr ?? threeYr ?? 5);

      // Aggressive: 1-year rate or 3-year rate or 8%
      setAggressiveRate(oneYr ?? threeYr ?? 8);
    }
  }, [data]);

  const handleSearch = () => {
    const ticker = tickerInput.trim().toUpperCase();
    if (ticker) {
      setActiveTicker(ticker);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      handleSearch();
    }
  };

  const resetToDefaults = () => {
    if (data) {
      const oneYr = data.dividendGrowth.oneYear;
      const threeYr = data.dividendGrowth.threeYear;
      const fiveYr = data.dividendGrowth.fiveYear;

      setConservativeRate(fiveYr !== null ? Math.max(0, fiveYr / 2) : 2);
      setModerateRate(fiveYr ?? threeYr ?? 5);
      setAggressiveRate(oneYr ?? threeYr ?? 8);
    }
  };

  // Generate projections based on real data and slider values
  const generateProjections = (metrics: DividendMetrics) => {
    if (!metrics.annualDividend) return [];

    const years = 10;
    const projections = [];

    for (let year = 1; year <= years; year++) {
      const noGrowth = metrics.annualDividend!;
      const conservative =
        metrics.annualDividend! * Math.pow(1 + conservativeRate / 100, year);
      const moderate =
        metrics.annualDividend! * Math.pow(1 + moderateRate / 100, year);
      const aggressive =
        metrics.annualDividend! * Math.pow(1 + aggressiveRate / 100, year);

      projections.push({
        year: new Date().getFullYear() + year,
        noGrowth: noGrowth.toFixed(2),
        conservative: conservative.toFixed(2),
        moderate: moderate.toFixed(2),
        aggressive: aggressive.toFixed(2),
      });
    }

    return projections;
  };

  const projections = data ? generateProjections(data) : [];

  // Calculate AI best guess
  const getBestGuess = (metrics: DividendMetrics) => {
    if (!metrics.annualDividend)
      return { year5: null, year10: null, growthRate: null };

    const growthRate =
      ((metrics.dividendGrowth.threeYear ?? 5) +
        (metrics.dividendGrowth.fiveYear ?? 5)) /
      2;

    const year5 = metrics.annualDividend * Math.pow(1 + growthRate / 100, 5);
    const year10 = metrics.annualDividend * Math.pow(1 + growthRate / 100, 10);

    return { year5, year10, growthRate };
  };

  const bestGuess = data
    ? getBestGuess(data)
    : { year5: null, year10: null, growthRate: null };

  // Determine recommendation
  const getRecommendation = (metrics: DividendMetrics) => {
    const payoutRatio = metrics.payoutRatio ?? 50;
    const growthRate = metrics.dividendGrowth.fiveYear ?? 0;

    if (payoutRatio < 50 && growthRate > 7) {
      return {
        action: "BUY",
        color: "bg-green-500",
        reason: "Strong growth with sustainable payout",
      };
    } else if (payoutRatio < 70 && growthRate > 4) {
      return {
        action: "HOLD",
        color: "bg-blue-500",
        reason: "Stable dividend with moderate growth",
      };
    } else if (payoutRatio > 80) {
      return {
        action: "CAUTION",
        color: "bg-amber-500",
        reason: "High payout ratio limits future growth",
      };
    } else {
      return {
        action: "HOLD",
        color: "bg-blue-500",
        reason: "Consistent dividend history",
      };
    }
  };

  return (
    <div className="space-y-6">
      {/* Search Card */}
      <Card>
        <CardHeader>
          <CardTitle>Dividend Prediction Forecast</CardTitle>
          <CardDescription>
            Project future dividend payments based on historical growth patterns
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Left side - Ticker Search */}
            <div className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter stock ticker (e.g., AAPL, JNJ, KO)"
                  value={tickerInput}
                  onChange={(e) => setTickerInput(e.target.value.toUpperCase())}
                  onKeyDown={handleKeyDown}
                  className="max-w-xs font-mono"
                />
                <Button
                  onClick={handleSearch}
                  disabled={loading || !tickerInput.trim()}
                >
                  <Search className="h-4 w-4 mr-2" />
                  {loading ? "Analyzing..." : "Analyze"}
                </Button>
              </div>

              {/* Quick search suggestions */}
              <div className="flex flex-wrap gap-2">
                <span className="text-sm text-muted-foreground">Popular:</span>
                {["AAPL", "JNJ", "KO", "O", "MSFT", "PG", "VZ"].map(
                  (ticker) => (
                    <Button
                      key={ticker}
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs"
                      onClick={() => {
                        setTickerInput(ticker);
                        setActiveTicker(ticker);
                      }}
                    >
                      {ticker}
                    </Button>
                  )
                )}
              </div>
            </div>

            {/* Right side - Growth Rate Sliders */}
            <div className="space-y-4 p-4 bg-muted/30 rounded-lg">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <SlidersHorizontal className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">
                    Projection Growth Rates
                  </span>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-7 text-xs"
                  onClick={resetToDefaults}
                  disabled={!data}
                >
                  <RotateCcw className="h-3 w-3 mr-1" />
                  Reset
                </Button>
              </div>

              {/* Conservative Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm text-muted-foreground">
                    Conservative
                  </Label>
                  <Badge
                    variant="secondary"
                    className="font-mono text-xs bg-gray-200"
                  >
                    {conservativeRate.toFixed(1)}%
                  </Badge>
                </div>
                <Slider
                  value={[conservativeRate]}
                  onValueChange={(v) => setConservativeRate(v[0])}
                  min={0}
                  max={15}
                  step={0.5}
                  className="[&_[role=slider]]:bg-gray-500"
                />
              </div>

              {/* Moderate Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm text-muted-foreground">
                    Moderate
                  </Label>
                  <Badge
                    variant="secondary"
                    className="font-mono text-xs bg-blue-100 text-blue-700"
                  >
                    {moderateRate.toFixed(1)}%
                  </Badge>
                </div>
                <Slider
                  value={[moderateRate]}
                  onValueChange={(v) => setModerateRate(v[0])}
                  min={0}
                  max={20}
                  step={0.5}
                  className="[&_[role=slider]]:bg-blue-500"
                />
              </div>

              {/* Aggressive Slider */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label className="text-sm text-muted-foreground">
                    Aggressive
                  </Label>
                  <Badge
                    variant="secondary"
                    className="font-mono text-xs bg-green-100 text-green-700"
                  >
                    {aggressiveRate.toFixed(1)}%
                  </Badge>
                </div>
                <Slider
                  value={[aggressiveRate]}
                  onValueChange={(v) => setAggressiveRate(v[0])}
                  min={0}
                  max={25}
                  step={0.5}
                  className="[&_[role=slider]]:bg-green-500"
                />
              </div>

              {data && (
                <p className="text-xs text-muted-foreground mt-2">
                  Defaults based on historical: 1-yr (
                  {data.dividendGrowth.oneYear?.toFixed(1) ?? "N/A"}%), 3-yr (
                  {data.dividendGrowth.threeYear?.toFixed(1) ?? "N/A"}%), 5-yr (
                  {data.dividendGrowth.fiveYear?.toFixed(1) ?? "N/A"}%)
                </p>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Loading State */}
      {loading && (
        <div className="space-y-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-64" />
          <Skeleton className="h-48" />
        </div>
      )}

      {/* Error State */}
      {error && (
        <Card className="border-red-200 bg-red-50">
          <CardContent className="pt-6">
            <div className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-5 w-5" />
              <span>Error loading data: {error}</span>
            </div>
          </CardContent>
        </Card>
      )}

      {/* No Data State */}
      {data && !data.hasData && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-8">
              <XCircle className="h-12 w-12 mx-auto mb-4 text-muted-foreground opacity-50" />
              <h3 className="text-lg font-medium mb-2">No Data Available</h3>
              <p className="text-muted-foreground">
                No dividend or financial data found for {data.ticker}. This
                stock may not pay dividends or data hasn't been loaded yet.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Results */}
      {data && data.hasData && !loading && (
        <>
          {/* Key Dividend Metrics Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between flex-wrap gap-4">
                <div>
                  <div className="flex items-center gap-3 flex-wrap">
                    <CardTitle className="text-2xl">
                      {data.ticker}
                      {data.companyName && ` - ${data.companyName}`}
                    </CardTitle>
                    {/* Dividend Streak Badge */}
                    {dividendStreak.badge && (
                      <Badge
                        className={`${dividendStreak.badge.color} text-white flex items-center gap-1`}
                      >
                        <dividendStreak.badge.icon className="h-3 w-3" />
                        {dividendStreak.badge.label}
                      </Badge>
                    )}
                  </div>
                  <CardDescription className="flex items-center gap-2 mt-1">
                    Key Dividend Metrics
                    {dividendStreak.years > 0 && (
                      <span className="text-green-600 font-medium">
                        • {dividendStreak.years} consecutive years of increases
                      </span>
                    )}
                    {dividendStreak.hasCut && (
                      <span className="text-amber-600 font-medium flex items-center gap-1">
                        <TrendingDown className="h-3 w-3" />
                        Previous dividend cut detected
                      </span>
                    )}
                  </CardDescription>
                </div>
                {data.currentPrice && (
                  <Badge variant="outline" className="text-lg px-3 py-1">
                    ${data.currentPrice.toFixed(2)}
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                {/* Most Recent Quarterly Dividend */}
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  {data.mostRecentDividend ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-muted-foreground" />
                      <p className="font-medium">Most Recent Dividend</p>
                    </div>
                    {data.mostRecentDividend ? (
                      <div className="text-sm text-muted-foreground mt-1">
                        <span className="text-foreground font-semibold">
                          ${data.mostRecentDividend.toFixed(4)}
                        </span>{" "}
                        per share
                        {data.annualDividend && (
                          <>
                            {" / "}
                            <span className="text-foreground font-semibold">
                              ${data.annualDividend.toFixed(2)}
                            </span>{" "}
                            annual
                            {data.dividendFrequency && (
                              <span className="text-xs">
                                {" "}
                                (${data.mostRecentDividend.toFixed(2)} ×{" "}
                                {data.dividendFrequency === "quarterly"
                                  ? "4"
                                  : data.dividendFrequency === "monthly"
                                  ? "12"
                                  : data.dividendFrequency === "semi-annual"
                                  ? "2"
                                  : "1"}
                                )
                              </span>
                            )}
                          </>
                        )}
                        {data.currentYield && (
                          <>
                            {" ("}
                            <span className="text-green-600 font-semibold">
                              {data.currentYield.toFixed(2)}%
                            </span>
                            {" yield)"}
                          </>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No dividend data available
                      </p>
                    )}
                    {/* Show TTM if different from forward rate */}
                    {data.annualDividendTTM &&
                      data.annualDividend &&
                      Math.abs(data.annualDividendTTM - data.annualDividend) >
                        0.01 && (
                        <div className="text-xs text-muted-foreground mt-1">
                          TTM (trailing 12 months): $
                          {data.annualDividendTTM.toFixed(2)}
                          {data.annualDividendTTM < data.annualDividend && (
                            <span className="text-green-600 ml-1">
                              (dividend was recently increased)
                            </span>
                          )}
                        </div>
                      )}
                    {data.mostRecentExDate && (
                      <div className="flex items-center gap-1 text-xs text-muted-foreground mt-1">
                        <Calendar className="h-3 w-3" />
                        Ex-Date:{" "}
                        {new Date(data.mostRecentExDate).toLocaleDateString()}
                        {data.mostRecentPaymentDate && (
                          <>
                            {" "}
                            • Payment:{" "}
                            {new Date(
                              data.mostRecentPaymentDate
                            ).toLocaleDateString()}
                          </>
                        )}
                      </div>
                    )}
                  </div>
                  {data.dividendFrequency && (
                    <Badge variant="secondary" className="text-xs">
                      {formatDividendFrequency(data.dividendFrequency)}
                    </Badge>
                  )}
                </div>

                {/* Payout Ratio */}
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  {data.payoutRatio !== null ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Percent className="h-4 w-4 text-muted-foreground" />
                      <p className="font-medium">Payout Ratio</p>
                    </div>
                    {data.payoutRatio !== null ? (
                      <p className="text-sm text-muted-foreground">
                        <span
                          className={`font-semibold ${
                            getPayoutRatioStatus(data.payoutRatio).color
                          }`}
                        >
                          {data.payoutRatio.toFixed(1)}%
                        </span>
                        {" of earnings paid as dividends "}
                        <span
                          className={
                            getPayoutRatioStatus(data.payoutRatio).color
                          }
                        >
                          ({getPayoutRatioStatus(data.payoutRatio).label})
                        </span>
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Unable to calculate - missing EPS or dividend data
                      </p>
                    )}
                  </div>
                </div>

                {/* Dividend Growth */}
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  {data.dividendGrowth.oneYear !== null ||
                  data.dividendGrowth.threeYear !== null ||
                  data.dividendGrowth.fiveYear !== null ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-4 w-4 text-muted-foreground" />
                      <p className="font-medium">Dividend Growth (CAGR)</p>
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {data.dividendGrowth.oneYear !== null ||
                      data.dividendGrowth.threeYear !== null ||
                      data.dividendGrowth.fiveYear !== null ? (
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          {data.dividendGrowth.oneYear !== null && (
                            <span>
                              1-Year:{" "}
                              <span
                                className={`font-semibold ${
                                  data.dividendGrowth.oneYear >= 0
                                    ? "text-green-600"
                                    : "text-red-600"
                                }`}
                              >
                                {data.dividendGrowth.oneYear >= 0 ? "+" : ""}
                                {data.dividendGrowth.oneYear.toFixed(1)}%
                              </span>
                            </span>
                          )}
                          {data.dividendGrowth.threeYear !== null && (
                            <span>
                              3-Year:{" "}
                              <span
                                className={`font-semibold ${
                                  data.dividendGrowth.threeYear >= 0
                                    ? "text-green-600"
                                    : "text-red-600"
                                }`}
                              >
                                {data.dividendGrowth.threeYear >= 0 ? "+" : ""}
                                {data.dividendGrowth.threeYear.toFixed(1)}%
                              </span>
                            </span>
                          )}
                          {data.dividendGrowth.fiveYear !== null && (
                            <span>
                              5-Year:{" "}
                              <span
                                className={`font-semibold ${
                                  data.dividendGrowth.fiveYear >= 0
                                    ? "text-green-600"
                                    : "text-red-600"
                                }`}
                              >
                                {data.dividendGrowth.fiveYear >= 0 ? "+" : ""}
                                {data.dividendGrowth.fiveYear.toFixed(1)}%
                              </span>
                            </span>
                          )}
                        </div>
                      ) : (
                        <span>
                          Insufficient dividend history to calculate growth
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* EPS */}
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  {data.eps.ttm !== null ? (
                    <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  ) : (
                    <XCircle className="h-5 w-5 text-muted-foreground mt-0.5 flex-shrink-0" />
                  )}
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <BarChart3 className="h-4 w-4 text-muted-foreground" />
                      <p className="font-medium">Earnings Per Share (EPS)</p>
                    </div>
                    {data.eps.ttm !== null ? (
                      <div className="text-sm text-muted-foreground mt-1">
                        <div className="flex flex-wrap gap-x-4 gap-y-1">
                          <span>
                            TTM:{" "}
                            <span className="text-foreground font-semibold">
                              ${data.eps.ttm.toFixed(2)}
                            </span>
                            <span className="text-xs ml-1">
                              (sum of last 4 quarters)
                            </span>
                          </span>
                        </div>
                        {(data.eps.threeYear !== null ||
                          data.eps.fiveYear !== null) && (
                          <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1">
                            {data.eps.threeYear !== null && (
                              <span>
                                3-Year Ago (Annual):{" "}
                                <span className="text-foreground font-semibold">
                                  ${data.eps.threeYear.toFixed(2)}
                                </span>
                              </span>
                            )}
                            {data.eps.fiveYear !== null && (
                              <span>
                                5-Year Ago (Annual):{" "}
                                <span className="text-foreground font-semibold">
                                  ${data.eps.fiveYear.toFixed(2)}
                                </span>
                              </span>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        No EPS data available
                      </p>
                    )}
                  </div>
                </div>

                {/* Dividend History Count */}
                <div className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                  <CheckCircle2 className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Calendar className="h-4 w-4 text-muted-foreground" />
                      <p className="font-medium">Dividend History</p>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {data.dividendHistory.length} dividend payments on record
                      {data.dividendHistory.length > 0 && (
                        <>
                          {" "}
                          (oldest:{" "}
                          {new Date(
                            data.dividendHistory[
                              data.dividendHistory.length - 1
                            ].ex_dividend_date
                          ).toLocaleDateString()}
                          )
                        </>
                      )}
                    </p>
                  </div>
                </div>
              </div>

              {/* AI Verdict Placeholder - keeping for later */}
              <div className="border-t pt-4 mt-4">
                <div className="flex items-start gap-3 p-4 bg-gradient-to-r from-purple-500/10 to-blue-500/10 rounded-lg border border-purple-500/20">
                  <Sparkles className="h-5 w-5 text-purple-500 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-purple-700 dark:text-purple-400">
                      AI Verdict
                    </p>
                    <p className="text-sm text-muted-foreground mt-1">
                      Based on the metrics above, {data.ticker} demonstrates{" "}
                      {(data.dividendGrowth.fiveYear ?? 0) > 7
                        ? "exceptional"
                        : (data.dividendGrowth.fiveYear ?? 0) > 4
                        ? "solid"
                        : "modest"}{" "}
                      dividend growth characteristics with{" "}
                      {(data.payoutRatio ?? 50) < 50
                        ? "significant"
                        : (data.payoutRatio ?? 50) < 70
                        ? "adequate"
                        : "limited"}{" "}
                      room for future increases. The dividend is{" "}
                      {(data.payoutRatio ?? 50) < 70
                        ? "well-supported"
                        : "stretched"}{" "}
                      by current earnings.
                    </p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Two Column Layout: History Chart + Investment Calculator */}
          <div className="grid gap-6 lg:grid-cols-2">
            {/* Dividend History Chart */}
            {dividendChartData.length > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <BarChart3 className="h-5 w-5 text-primary" />
                    Dividend History
                  </CardTitle>
                  <CardDescription>
                    Annual dividend payments over time
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="h-[300px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={dividendChartData}>
                        <CartesianGrid
                          strokeDasharray="3 3"
                          className="opacity-30"
                        />
                        <XAxis
                          dataKey="year"
                          tick={{ fontSize: 12 }}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis
                          tick={{ fontSize: 12 }}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(value) => `$${value.toFixed(2)}`}
                        />
                        <Tooltip
                          contentStyle={{
                            backgroundColor: "hsl(var(--background))",
                            border: "1px solid hsl(var(--border))",
                            borderRadius: "8px",
                          }}
                          formatter={(value: number, name: string) => [
                            `$${value.toFixed(4)}`,
                            name === "annual"
                              ? "Annual Total"
                              : "Avg Per Payment",
                          ]}
                          labelFormatter={(label) => `Year ${label}`}
                        />
                        <Bar
                          dataKey="annual"
                          fill="hsl(var(--primary))"
                          radius={[4, 4, 0, 0]}
                          name="Annual Total"
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  {/* Year-over-year change indicator */}
                  {dividendChartData.length >= 2 && (
                    <div className="mt-4 flex items-center justify-between text-sm">
                      <span className="text-muted-foreground">
                        {dividendChartData[0].year}: $
                        {dividendChartData[0].annual.toFixed(2)}
                      </span>
                      <span className="flex items-center gap-1">
                        {dividendChartData[dividendChartData.length - 1]
                          .annual > dividendChartData[0].annual ? (
                          <TrendingUp className="h-4 w-4 text-green-500" />
                        ) : (
                          <TrendingDown className="h-4 w-4 text-red-500" />
                        )}
                        <span
                          className={
                            dividendChartData[dividendChartData.length - 1]
                              .annual > dividendChartData[0].annual
                              ? "text-green-600"
                              : "text-red-600"
                          }
                        >
                          {(
                            (dividendChartData[dividendChartData.length - 1]
                              .annual /
                              dividendChartData[0].annual -
                              1) *
                            100
                          ).toFixed(1)}
                          %
                        </span>
                        <span className="text-muted-foreground">
                          total change
                        </span>
                      </span>
                      <span className="text-muted-foreground">
                        {dividendChartData[dividendChartData.length - 1].year}:
                        $
                        {dividendChartData[
                          dividendChartData.length - 1
                        ].annual.toFixed(2)}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Investment Income Calculator */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calculator className="h-5 w-5 text-primary" />
                  Investment Income Calculator
                </CardTitle>
                <CardDescription>
                  See what income you'd receive from an investment
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Investment Amount Input */}
                <div className="space-y-2">
                  <Label htmlFor="investment-amount">Investment Amount</Label>
                  <div className="relative">
                    <DollarSign className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="investment-amount"
                      type="number"
                      value={investmentAmount}
                      onChange={(e) => setInvestmentAmount(e.target.value)}
                      className="pl-9 text-lg font-mono"
                      placeholder="10000"
                    />
                  </div>
                  {/* Quick amount buttons */}
                  <div className="flex flex-wrap gap-2">
                    {[1000, 5000, 10000, 25000, 50000, 100000].map((amount) => (
                      <Button
                        key={amount}
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => setInvestmentAmount(amount.toString())}
                      >
                        ${amount.toLocaleString()}
                      </Button>
                    ))}
                  </div>
                </div>

                {/* Results */}
                {investmentCalc && (
                  <div className="space-y-4">
                    {/* Current Income */}
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 bg-muted/50 rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          Shares You'd Own
                        </p>
                        <p className="text-2xl font-bold">
                          {investmentCalc.shares.toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          @ ${data.currentPrice?.toFixed(2)}/share
                        </p>
                      </div>
                      <div className="p-4 bg-green-50 dark:bg-green-950/20 rounded-lg">
                        <p className="text-sm text-muted-foreground">
                          Annual Income
                        </p>
                        <p className="text-2xl font-bold text-green-600">
                          ${investmentCalc.annualIncome.toFixed(2)}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          ${investmentCalc.monthlyIncome.toFixed(2)}/month
                        </p>
                      </div>
                    </div>

                    {/* Yield on Cost Projections */}
                    <div className="border-t pt-4">
                      <div className="flex items-center gap-2 mb-3">
                        <PiggyBank className="h-4 w-4 text-muted-foreground" />
                        <p className="text-sm font-medium">
                          Yield on Cost Projections
                        </p>
                        <Badge variant="outline" className="text-xs">
                          @ {moderateRate.toFixed(1)}% growth
                        </Badge>
                      </div>
                      <div className="grid grid-cols-3 gap-3">
                        <div className="text-center p-3 bg-muted/50 rounded-lg">
                          <p className="text-xs text-muted-foreground mb-1">
                            Today
                          </p>
                          <p className="text-lg font-bold">
                            {investmentCalc.currentYield.toFixed(2)}%
                          </p>
                          <p className="text-xs text-muted-foreground">
                            ${investmentCalc.annualIncome.toFixed(0)}/yr
                          </p>
                        </div>
                        <div className="text-center p-3 bg-blue-50 dark:bg-blue-950/20 rounded-lg">
                          <p className="text-xs text-muted-foreground mb-1">
                            Year 5
                          </p>
                          <p className="text-lg font-bold text-blue-600">
                            {investmentCalc.year5YieldOnCost.toFixed(2)}%
                          </p>
                          <p className="text-xs text-muted-foreground">
                            ${investmentCalc.year5Income.toFixed(0)}/yr
                          </p>
                        </div>
                        <div className="text-center p-3 bg-green-50 dark:bg-green-950/20 rounded-lg">
                          <p className="text-xs text-muted-foreground mb-1">
                            Year 10
                          </p>
                          <p className="text-lg font-bold text-green-600">
                            {investmentCalc.year10YieldOnCost.toFixed(2)}%
                          </p>
                          <p className="text-xs text-muted-foreground">
                            ${investmentCalc.year10Income.toFixed(0)}/yr
                          </p>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground mt-2 text-center">
                        Yield on cost = your dividend income ÷ your original
                        investment
                      </p>
                    </div>
                  </div>
                )}

                {!investmentCalc && (
                  <div className="text-center py-4 text-muted-foreground">
                    <Calculator className="h-8 w-8 mx-auto mb-2 opacity-50" />
                    <p className="text-sm">
                      Enter an investment amount to see projected income
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Projection Scenarios Table */}
          {projections.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>10-Year Dividend Projection Scenarios</CardTitle>
                <CardDescription>
                  Annual dividend per share under different growth assumptions
                  (adjust rates above)
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="rounded-lg border overflow-hidden">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Year</TableHead>
                        <TableHead className="text-right">
                          No Growth (0%)
                        </TableHead>
                        <TableHead className="text-right">
                          <span className="text-gray-600">
                            Conservative ({conservativeRate.toFixed(1)}%)
                          </span>
                        </TableHead>
                        <TableHead className="text-right">
                          <span className="text-blue-600">
                            Moderate ({moderateRate.toFixed(1)}%)
                          </span>
                        </TableHead>
                        <TableHead className="text-right">
                          <span className="text-green-600">
                            Aggressive ({aggressiveRate.toFixed(1)}%)
                          </span>
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {projections.map((proj) => (
                        <TableRow key={proj.year}>
                          <TableCell className="font-medium">
                            {proj.year}
                          </TableCell>
                          <TableCell className="text-right text-muted-foreground">
                            ${proj.noGrowth}
                          </TableCell>
                          <TableCell className="text-right text-gray-600 dark:text-gray-400">
                            ${proj.conservative}
                          </TableCell>
                          <TableCell className="text-right text-blue-600 dark:text-blue-400 font-medium">
                            ${proj.moderate}
                          </TableCell>
                          <TableCell className="text-right text-green-600 dark:text-green-400 font-medium">
                            ${proj.aggressive}
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                <div className="grid grid-cols-4 gap-4 mt-6">
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground mb-1">
                          No Growth
                        </p>
                        <p className="text-2xl font-bold">
                          ${projections[9]?.noGrowth}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Year 10
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground mb-1">
                          Conservative
                        </p>
                        <p className="text-2xl font-bold text-gray-600 dark:text-gray-400">
                          ${projections[9]?.conservative}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Year 10
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground mb-1">
                          Moderate
                        </p>
                        <p className="text-2xl font-bold text-blue-600 dark:text-blue-400">
                          ${projections[9]?.moderate}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Year 10
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardContent className="pt-6">
                      <div className="text-center">
                        <p className="text-sm text-muted-foreground mb-1">
                          Aggressive
                        </p>
                        <p className="text-2xl font-bold text-green-600 dark:text-green-400">
                          ${projections[9]?.aggressive}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          Year 10
                        </p>
                      </div>
                    </CardContent>
                  </Card>
                </div>
              </CardContent>
            </Card>
          )}

          {/* AI Best Guess - Placeholder for later */}
          {bestGuess.year5 && bestGuess.year10 && (
            <Card>
              <CardHeader>
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 text-purple-500" />
                  <CardTitle>AI Best Guess Forecast</CardTitle>
                </div>
                <CardDescription>
                  Probabilistic model prediction (coming soon)
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid md:grid-cols-2 gap-4">
                  <Card className="border-purple-500/20 bg-purple-500/5">
                    <CardContent className="pt-6">
                      <p className="text-sm text-muted-foreground mb-2">
                        Expected 5-Year Dividend
                      </p>
                      <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">
                        ${bestGuess.year5.toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {(
                          (bestGuess.year5 / (data.annualDividend ?? 1) - 1) *
                          100
                        ).toFixed(1)}
                        % total increase
                      </p>
                    </CardContent>
                  </Card>
                  <Card className="border-purple-500/20 bg-purple-500/5">
                    <CardContent className="pt-6">
                      <p className="text-sm text-muted-foreground mb-2">
                        Expected 10-Year Dividend
                      </p>
                      <p className="text-3xl font-bold text-purple-600 dark:text-purple-400">
                        ${bestGuess.year10.toFixed(2)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {(
                          (bestGuess.year10 / (data.annualDividend ?? 1) - 1) *
                          100
                        ).toFixed(1)}
                        % total increase
                      </p>
                    </CardContent>
                  </Card>
                </div>

                <div className="border-t pt-6">
                  <h4 className="font-semibold mb-3 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" />
                    Investment Recommendation
                  </h4>
                  <div className="space-y-3">
                    {(() => {
                      const rec = getRecommendation(data);
                      return (
                        <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                          <Badge className={`${rec.color} text-white`}>
                            {rec.action}
                          </Badge>
                          <div className="flex-1">
                            <p className="font-medium">{rec.reason}</p>
                            <p className="text-sm text-muted-foreground mt-1">
                              Confidence Level:{" "}
                              {(data.payoutRatio ?? 50) < 50
                                ? "High"
                                : (data.payoutRatio ?? 50) < 70
                                ? "Medium"
                                : "Medium-Low"}
                            </p>
                          </div>
                        </div>
                      );
                    })()}

                    <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                      <AlertCircle className="h-5 w-5 text-blue-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium">Portfolio Fit</p>
                        <p className="text-sm text-muted-foreground">
                          {(data.currentYield ?? 0) > 3
                            ? "Suitable for income-focused portfolios seeking current yield"
                            : "Better suited for dividend growth portfolios prioritizing future income"}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-start gap-3 p-4 bg-muted/50 rounded-lg">
                      <AlertCircle className="h-5 w-5 text-amber-500 mt-0.5 flex-shrink-0" />
                      <div>
                        <p className="font-medium">Risk Considerations</p>
                        <p className="text-sm text-muted-foreground">
                          {(data.payoutRatio ?? 50) > 70
                            ? "High payout ratio suggests limited flexibility during economic downturns"
                            : "Sustainable payout ratio provides cushion for maintaining dividends during challenging periods"}
                        </p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Assumptions Section */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">
                Model Assumptions & Data Sources
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 text-sm">
                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <h5 className="font-semibold mb-2">
                      Growth Rate Assumptions
                    </h5>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>
                        • <strong>No Growth:</strong> Assumes 0% annual dividend
                        increase
                      </li>
                      <li>
                        • <strong>Moderate:</strong> Uses 5-year historical CAGR
                        ({(data.dividendGrowth.fiveYear ?? 5).toFixed(1)}%)
                      </li>
                      <li>
                        • <strong>Aggressive:</strong> Uses 1-year growth rate (
                        {(
                          data.dividendGrowth.oneYear ??
                          data.dividendGrowth.threeYear ??
                          7
                        ).toFixed(1)}
                        %)
                      </li>
                      <li>
                        • <strong>Best Guess:</strong> Weighted average of 3 &
                        5-year rates ({(bestGuess.growthRate ?? 5).toFixed(1)}%)
                      </li>
                    </ul>
                  </div>
                  <div>
                    <h5 className="font-semibold mb-2">Data Sources</h5>
                    <ul className="space-y-1 text-muted-foreground">
                      <li>• Historical dividend payments from Alpha Vantage</li>
                      <li>
                        • TTM EPS from quarterly earnings reports (last 4
                        quarters)
                      </li>
                      <li>• Historical EPS from annual reports</li>
                      <li>• Current stock prices from daily data feed</li>
                      <li>
                        • {data.dividendHistory.length} dividend records
                        analyzed
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="border-t pt-3 mt-3">
                  <h5 className="font-semibold mb-2">Important Disclaimers</h5>
                  <ul className="space-y-1 text-muted-foreground">
                    <li>
                      • Past performance does not guarantee future results.
                      Dividend growth rates are subject to change based on
                      company performance.
                    </li>
                    <li>
                      • Projections assume no dividend cuts or suspensions.
                      Economic conditions may impact actual results.
                    </li>
                    <li>
                      • Recommendations are for informational purposes only and
                      should not be considered financial advice.
                    </li>
                  </ul>
                </div>

                <div className="border-t pt-3 mt-3">
                  <p className="text-xs text-muted-foreground italic">
                    Data last refreshed: {new Date().toLocaleDateString()} |
                    Model Version: 2.1
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {/* Initial State */}
      {!activeTicker && !loading && (
        <Card>
          <CardContent className="pt-6">
            <div className="text-center py-12 text-muted-foreground">
              <TrendingUp className="h-16 w-16 mx-auto mb-4 opacity-30" />
              <h3 className="text-lg font-medium mb-2">
                Analyze Dividend Growth Potential
              </h3>
              <p className="max-w-md mx-auto">
                Enter a stock ticker above to see dividend history charts,
                streak status, investment income calculator, growth rates,
                payout sustainability, and 10-year projections.
              </p>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
