"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import type { PoliticianPortfolio } from "@/lib/types/congress";
import {
  TrendingUp,
  AlertTriangle,
  CheckCircle2,
  BarChart3,
  Clock,
  DollarSign,
  Activity,
} from "lucide-react";

type PoliticianAnalyticsProps = {
  politician: PoliticianPortfolio;
};

export function PoliticianAnalytics({ politician }: PoliticianAnalyticsProps) {
  // Calculate metrics based on politician's portfolio
  const isPositiveGain = politician.stats.gainLossPercent.startsWith("+");
  const performanceScore = isPositiveGain ? 75 : 40;

  // Risk score based on concentration
  const topHoldingPercent =
    politician.holdings.length > 0 && politician.sectorData.length > 0
      ? politician.sectorData[0].value
      : 0;
  const riskScore =
    topHoldingPercent > 40 ? 80 : topHoldingPercent > 25 ? 60 : 40;

  // Diversification based on number of sectors
  const diversificationScore = Math.min(politician.sectorData.length * 15, 100);

  // Transparency score based on reporting gap
  const avgGap = politician.stats.avgReportingGap || 30;
  const transparencyScore = avgGap < 30 ? 85 : avgGap < 45 ? 60 : 35;

  // Trading frequency
  const tradingFrequency =
    politician.stats.totalTransactions > 50
      ? "High"
      : politician.stats.totalTransactions > 20
      ? "Moderate"
      : "Low";

  return (
    <div className="space-y-6">
      {/* AI Portfolio Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            AI Portfolio Analysis for {politician.name}
          </CardTitle>
          <CardDescription>
            Insights based on disclosed trading patterns and performance
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Score Metrics */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Performance</span>
                <span className="text-sm font-bold">
                  {performanceScore}/100
                </span>
              </div>
              <Progress value={performanceScore} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {isPositiveGain
                  ? "Positive estimated returns"
                  : "Negative estimated returns"}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Concentration Risk</span>
                <span className="text-sm font-bold">{riskScore}/100</span>
              </div>
              <Progress value={riskScore} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {riskScore >= 70
                  ? "High sector concentration"
                  : riskScore >= 50
                  ? "Moderate concentration"
                  : "Well balanced"}
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Diversification</span>
                <span className="text-sm font-bold">
                  {diversificationScore}/100
                </span>
              </div>
              <Progress value={diversificationScore} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {politician.sectorData.length} sectors represented
              </p>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-sm font-medium">Transparency</span>
                <span className="text-sm font-bold">
                  {transparencyScore}/100
                </span>
              </div>
              <Progress value={transparencyScore} className="h-2" />
              <p className="text-xs text-muted-foreground">
                {avgGap} day avg. disclosure delay
              </p>
            </div>
          </div>

          {/* Key Insights */}
          <div className="space-y-3">
            <h3 className="font-semibold">Key Insights</h3>
            <div className="space-y-2">
              {isPositiveGain ? (
                <div className="flex items-start gap-3 rounded-lg bg-green-50 p-3 dark:bg-green-950/20">
                  <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-500" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      Positive Portfolio Performance
                    </p>
                    <p className="text-xs text-muted-foreground">
                      This portfolio has estimated gains of{" "}
                      {politician.stats.gainLossPercent}, suggesting
                      {politician.stats.totalTransactions > 30
                        ? " active and successful trading"
                        : " good timing on trades"}
                      .
                    </p>
                  </div>
                </div>
              ) : (
                <div className="flex items-start gap-3 rounded-lg bg-red-50 p-3 dark:bg-red-950/20">
                  <AlertTriangle className="h-5 w-5 text-red-600 dark:text-red-500" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">
                      Portfolio Underperformance
                    </p>
                    <p className="text-xs text-muted-foreground">
                      This portfolio shows estimated losses of{" "}
                      {politician.stats.gainLossPercent}, which could indicate
                      poor timing or sector headwinds.
                    </p>
                  </div>
                </div>
              )}

              {politician.sectorData.length > 0 && (
                <div className="flex items-start gap-3 rounded-lg bg-blue-50 p-3 dark:bg-blue-950/20">
                  <TrendingUp className="h-5 w-5 text-blue-600 dark:text-blue-500" />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Sector Focus</p>
                    <p className="text-xs text-muted-foreground">
                      Largest allocation to {politician.sectorData[0].name} (
                      {politician.sectorData[0].value}%)
                      {topHoldingPercent > 30 &&
                        " - this represents significant concentration risk"}
                      .
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-start gap-3 rounded-lg bg-purple-50 p-3 dark:bg-purple-950/20">
                <Activity className="h-5 w-5 text-purple-600 dark:text-purple-500" />
                <div className="flex-1">
                  <p className="text-sm font-medium">Trading Activity</p>
                  <p className="text-xs text-muted-foreground">
                    {tradingFrequency} trading frequency with{" "}
                    {politician.stats.totalTransactions} total transactions
                    disclosed. Currently holds{" "}
                    {politician.stats.numberOfHoldings} positions.
                  </p>
                </div>
              </div>

              {politician.stats.avgReportingGap !== null && (
                <div
                  className={`flex items-start gap-3 rounded-lg p-3 ${
                    avgGap > 45
                      ? "bg-yellow-50 dark:bg-yellow-950/20"
                      : "bg-gray-50 dark:bg-gray-950/20"
                  }`}
                >
                  <Clock
                    className={`h-5 w-5 ${
                      avgGap > 45 ? "text-yellow-600" : "text-gray-600"
                    }`}
                  />
                  <div className="flex-1">
                    <p className="text-sm font-medium">Disclosure Timing</p>
                    <p className="text-xs text-muted-foreground">
                      Average {avgGap} days between transaction and disclosure.
                      {avgGap > 45 &&
                        " This exceeds the 45-day legal requirement in some cases."}
                      {avgGap < 30 && " Generally timely disclosures."}
                    </p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Trading Pattern Analysis */}
      <Card>
        <CardHeader>
          <CardTitle>Trading Pattern Analysis</CardTitle>
          <CardDescription>
            Detected patterns in stock selection and timing
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Sector Preference</p>
                <p className="text-xs text-muted-foreground">
                  {politician.sectorData.length > 0
                    ? `Strong bias towards ${politician.sectorData[0].name}`
                    : "No clear sector preference"}
                </p>
              </div>
              <Badge>
                {politician.sectorData.length > 0 &&
                politician.sectorData[0].value > 30
                  ? "High Concentration"
                  : "Moderate"}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Trading Style</p>
                <p className="text-xs text-muted-foreground">
                  {tradingFrequency === "High"
                    ? "Active trader with frequent transactions"
                    : tradingFrequency === "Moderate"
                    ? "Moderate trading activity"
                    : "Buy-and-hold approach"}
                </p>
              </div>
              <Badge
                variant={tradingFrequency === "High" ? "default" : "secondary"}
              >
                {tradingFrequency}
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Position Sizing</p>
                <p className="text-xs text-muted-foreground">
                  {politician.stats.numberOfHoldings > 10
                    ? "Diversified approach with many positions"
                    : politician.stats.numberOfHoldings > 5
                    ? "Moderate number of positions"
                    : "Concentrated portfolio"}
                </p>
              </div>
              <Badge variant="outline">
                {politician.stats.numberOfHoldings} positions
              </Badge>
            </div>

            <div className="flex items-center justify-between rounded-lg border p-3">
              <div>
                <p className="text-sm font-medium">Disclosure Compliance</p>
                <p className="text-xs text-muted-foreground">
                  {avgGap < 30
                    ? "Generally timely disclosures"
                    : avgGap < 45
                    ? "Disclosure timing within legal limits"
                    : "Some late disclosures detected"}
                </p>
              </div>
              <Badge
                variant={
                  avgGap > 45
                    ? "destructive"
                    : avgGap > 30
                    ? "secondary"
                    : "default"
                }
                className={avgGap <= 30 ? "bg-green-600" : ""}
              >
                {avgGap <= 30
                  ? "Good"
                  : avgGap <= 45
                  ? "Acceptable"
                  : "Concerns"}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <DollarSign className="h-4 w-4" />
              Portfolio Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Est. Value</span>
                <span className="font-medium">
                  {politician.stats.totalValue}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Est. Gain/Loss</span>
                <span
                  className={`font-medium ${
                    isPositiveGain ? "text-green-600" : "text-red-600"
                  }`}
                >
                  {politician.stats.totalGainLoss}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Holdings</span>
                <span className="font-medium">
                  {politician.stats.numberOfHoldings}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Activity className="h-4 w-4" />
              Activity Summary
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Total Trades</span>
                <span className="font-medium">
                  {politician.stats.totalTransactions}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Last Trade</span>
                <span className="font-medium">
                  {politician.stats.lastTransactionDate}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Sectors</span>
                <span className="font-medium">
                  {politician.sectorData.length}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Clock className="h-4 w-4" />
              Transparency
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-muted-foreground">
                  Avg. Disclosure Gap
                </span>
                <span className="font-medium">
                  {politician.stats.avgReportingGap !== null
                    ? `${politician.stats.avgReportingGap} days`
                    : "N/A"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Compliance</span>
                <span
                  className={`font-medium ${
                    avgGap <= 30
                      ? "text-green-600"
                      : avgGap <= 45
                      ? "text-yellow-600"
                      : "text-red-600"
                  }`}
                >
                  {avgGap <= 30
                    ? "Good"
                    : avgGap <= 45
                    ? "Acceptable"
                    : "Concerns"}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Chamber</span>
                <span className="font-medium">
                  {politician.chamber === "Senate" ? "Senate" : "House"}
                </span>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
