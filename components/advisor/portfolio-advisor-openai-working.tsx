"use client";

import { useState } from "react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Sparkles, TrendingUp, Target, Shield, Zap, X } from "lucide-react";
import type { UIPortfolio } from "@/lib/types/database";
import AiPlanResults, {
  IntakePlannerResult,
} from "@/components/advisor/ai-plan-results-openai-working";
import { cn } from "@/lib/utils";

type PortfolioAdvisorProps = {
  portfolio: UIPortfolio;
};

export function PortfolioAdvisor({ portfolio }: PortfolioAdvisorProps) {
  // Portfolio Goal & Strategy
  const [portfolioGoal, setPortfolioGoal] = useState(
    "Grow passive income for retirement"
  );
  const [strategyType, setStrategyType] = useState<string>("dividend_growth");
  const [riskLevel, setRiskLevel] = useState<string>("moderate");
  const [timeHorizon, setTimeHorizon] = useState<string>("10");

  // Capital & Deposits
  const [startingCash, setStartingCash] = useState("10000");
  const [monthlyDeposits, setMonthlyDeposits] = useState("500");

  // Tickers to Research
  const [tickerInput, setTickerInput] = useState("");
  const [tickersToResearch, setTickersToResearch] = useState<string[]>(["AXP"]);
  //What mode to use.
  const [mode, setMode] = useState<"test" | "live">("test");

  // Constraints
  const [maxPositionPct, setMaxPositionPct] = useState("15");
  const [maxSectorPct, setMaxSectorPct] = useState("30");
  const [minCashReservedPct, setMinCashReservedPct] = useState("5");
  const [allowFractional, setAllowFractional] = useState(true);

  // Notes
  const [notes, setNotes] = useState(
    "Focus on quality dividend growers. Prefer companies with 10+ year track record. Avoid high debt."
  );

  // Planning state
  const [isGenerating, setIsGenerating] = useState(false);
  const [planGenerated, setPlanGenerated] = useState(false);

  const [intakeResult, setIntakeResult] = useState<IntakePlannerResult | null>(
    null
  );

  const addTicker = () => {
    if (tickerInput && !tickersToResearch.includes(tickerInput.toUpperCase())) {
      setTickersToResearch([...tickersToResearch, tickerInput.toUpperCase()]);
      setTickerInput("");
    }
  };

  const removeTicker = (ticker: string) => {
    setTickersToResearch(tickersToResearch.filter((t) => t !== ticker));
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
      e.preventDefault();
      addTicker();
    }
  };

  const generatePlan = async () => {
    try {
      setIsGenerating(true);
      setPlanGenerated(false);

      const res = await fetch("/api/portfolio-advisor/intake-plan", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          portfolioGoal,
          strategyType,
          riskLevel,
          timeHorizon,
          startingCash,
          monthlyDeposits,
          maxPositionPct,
          maxSectorPct,
          minCashReservedPct,
          allowFractional,
          notes,
          tickersToResearch,
          holdings: portfolio.holdings,
          mode,
        }),
      });

      const data = await res.json();
      setIntakeResult(data as IntakePlannerResult);
      setPlanGenerated(true);
    } catch (error) {
      console.error("Error generating intake plan:", error);
      setIntakeResult({
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Unknown error generating intake plan.",
      });
      setPlanGenerated(true);
    } finally {
      setIsGenerating(false);
    }
  };

  // Compute investable amount
  const investableAmount = Number.parseFloat(startingCash) || 0;
  const minCashReserved =
    (investableAmount * (Number.parseFloat(minCashReservedPct) || 0)) / 100;
  const availableToInvest = investableAmount - minCashReserved;

  return (
    <div className="container mx-auto max-w-7xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-4xl font-bold text-foreground mb-2">
          Portfolio Advisor - OpenAI Configure
        </h1>
        <p className="text-lg text-muted-foreground">
          Configure your investment preferences and let AI optimize your
          portfolio strategy
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Main Configuration Panel */}
        <div className="space-y-6">
          {/* Current Holdings Summary */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                Current Portfolio: {portfolio.name}
              </CardTitle>
              <CardDescription>
                Your holdings that will be analyzed and optimized
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Stocks Value
                    </p>
                    <p className="text-xl font-bold text-foreground">
                      {portfolio.stats.stocksValue}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Cash</p>
                    <p className="text-xl font-bold text-foreground">
                      {portfolio.stats.cashBalance}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Total Value</p>
                    <p className="text-xl font-bold text-foreground">
                      {portfolio.stats.portfolioValue}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">
                      Annual Income
                    </p>
                    <p className="text-xl font-bold text-foreground">
                      {portfolio.stats.annualIncome}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Avg Yield</p>
                    <p className="text-xl font-bold text-foreground">
                      {portfolio.stats.avgYield}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-muted-foreground">Holdings</p>
                    <p className="text-xl font-bold text-foreground">
                      {portfolio.holdings.length}
                    </p>
                  </div>
                </div>

                <div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Current Positions ({portfolio.holdings.length} holdings):
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {portfolio.holdings.map((holding) => (
                      <Badge
                        key={holding.symbol}
                        variant="secondary"
                        className="text-sm"
                      >
                        {holding.symbol} - {holding.shares} shares @ $
                        {holding.avgCost.toFixed(2)}
                      </Badge>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Portfolio Goal & Strategy */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-primary" />
                Investment Strategy
              </CardTitle>
              <CardDescription>
                Define your portfolio goals and risk preferences
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="portfolio-goal">Portfolio Goal</Label>
                <Textarea
                  id="portfolio-goal"
                  placeholder="e.g., Build passive income for early retirement in 10 years"
                  value={portfolioGoal}
                  onChange={(e) => setPortfolioGoal(e.target.value)}
                  rows={2}
                  className="mt-1"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="strategy-type">Strategy Type</Label>
                  <Select value={strategyType} onValueChange={setStrategyType}>
                    <SelectTrigger id="strategy-type" className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="dividend_growth">
                        Dividend Growth
                      </SelectItem>
                      <SelectItem value="high_yield">High Yield</SelectItem>
                      <SelectItem value="balanced">Balanced</SelectItem>
                      <SelectItem value="total_return">Total Return</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="risk-level">Risk Tolerance</Label>
                  <Select value={riskLevel} onValueChange={setRiskLevel}>
                    <SelectTrigger id="risk-level" className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="conservative">Conservative</SelectItem>
                      <SelectItem value="moderate">Moderate</SelectItem>
                      <SelectItem value="aggressive">Aggressive</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="time-horizon">Time Horizon (Years)</Label>
                  <Select value={timeHorizon} onValueChange={setTimeHorizon}>
                    <SelectTrigger id="time-horizon" className="mt-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="3">3 Years</SelectItem>
                      <SelectItem value="5">5 Years</SelectItem>
                      <SelectItem value="10">10 Years</SelectItem>
                      <SelectItem value="20">20 Years</SelectItem>
                      <SelectItem value="30">30+ Years</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Capital Configuration */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-5 w-5 text-primary" />
                Capital & Contributions
              </CardTitle>
              <CardDescription>
                Configure your investment capital and deposits
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="starting-cash">
                    New Capital to Deploy ($)
                  </Label>
                  <Input
                    id="starting-cash"
                    type="number"
                    placeholder="10000"
                    value={startingCash}
                    onChange={(e) => setStartingCash(e.target.value)}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Additional cash to invest now
                  </p>
                </div>

                <div>
                  <Label htmlFor="monthly-deposits">
                    Monthly Contribution ($)
                  </Label>
                  <Input
                    id="monthly-deposits"
                    type="number"
                    placeholder="500"
                    value={monthlyDeposits}
                    onChange={(e) => setMonthlyDeposits(e.target.value)}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Recurring investment amount
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Tickers to Research */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-5 w-5 text-primary" />
                Tickers to Research
              </CardTitle>
              <CardDescription>
                Add stocks/ETFs you want the AI to analyze for potential
                addition
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <label className="text-xs font-medium text-muted-foreground">
                  Mode
                </label>
                <div className="flex gap-2 items-center">
                  <button
                    type="button"
                    onClick={() => setMode("test")}
                    className={cn(
                      "px-2 py-1 text-xs rounded-md border",
                      mode === "test"
                        ? "bg-primary text-primary-foreground"
                        : "bg-background text-muted-foreground"
                    )}
                  >
                    Test
                  </button>
                  <button
                    type="button"
                    onClick={() => setMode("live")}
                    className={cn(
                      "px-2 py-1 text-xs rounded-md border",
                      mode === "live"
                        ? "bg-primary text-primary-foreground"
                        : "bg-background text-muted-foreground"
                    )}
                  >
                    Live
                  </button>
                </div>
              </div>
            </CardContent>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Input
                  placeholder="Enter ticker symbol (e.g., SCHD)"
                  value={tickerInput}
                  onChange={(e) => setTickerInput(e.target.value.toUpperCase())}
                  onKeyDown={handleKeyDown}
                  className="flex-1"
                />
                <Button onClick={addTicker} variant="outline">
                  Add
                </Button>
              </div>

              <div className="flex flex-wrap gap-2">
                {tickersToResearch.map((ticker) => (
                  <Badge
                    key={ticker}
                    variant="secondary"
                    className="text-sm flex items-center gap-1"
                  >
                    {ticker}
                    <button
                      onClick={() => removeTicker(ticker)}
                      className="ml-1 hover:text-destructive"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  </Badge>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Constraints */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5 text-primary" />
                Portfolio Constraints
              </CardTitle>
              <CardDescription>
                Set limits and rules for your portfolio
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="max-position">Max Position Size (%)</Label>
                  <Input
                    id="max-position"
                    type="number"
                    placeholder="15"
                    value={maxPositionPct}
                    onChange={(e) => setMaxPositionPct(e.target.value)}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Limit single stock exposure
                  </p>
                </div>

                <div>
                  <Label htmlFor="max-sector">Max Sector Allocation (%)</Label>
                  <Input
                    id="max-sector"
                    type="number"
                    placeholder="30"
                    value={maxSectorPct}
                    onChange={(e) => setMaxSectorPct(e.target.value)}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Limit sector concentration
                  </p>
                </div>

                <div>
                  <Label htmlFor="min-cash">Min Cash Reserved (%)</Label>
                  <Input
                    id="min-cash"
                    type="number"
                    placeholder="5"
                    value={minCashReservedPct}
                    onChange={(e) => setMinCashReservedPct(e.target.value)}
                    className="mt-1"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Keep as emergency buffer
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
                <div>
                  <Label htmlFor="fractional">Allow Fractional Shares</Label>
                  <p className="text-sm text-muted-foreground">
                    Buy partial shares to fully invest capital
                  </p>
                </div>
                <Switch
                  id="fractional"
                  checked={allowFractional}
                  onCheckedChange={setAllowFractional}
                />
              </div>
            </CardContent>
          </Card>

          {/* Notes */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle>Additional Notes</CardTitle>
              <CardDescription>
                Any other preferences or constraints for the AI to consider
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Textarea
                placeholder="e.g., Focus on dividend aristocrats, avoid oil companies, prefer US-based..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={3}
              />
            </CardContent>
          </Card>
        </div>

        {/* AI Plan Panel */}
        <div className="space-y-6">
          {/* Generate Button & Summary */}
          <Card className="border-2">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Sparkles className="h-5 w-5 text-primary" />
                Generate AI Investment Plan
              </CardTitle>
              <CardDescription>
                Let our AI analyze your portfolio and create an optimized
                investment strategy
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <Button
                onClick={generatePlan}
                disabled={isGenerating}
                size="lg"
                className="w-full h-14 text-lg"
              >
                {isGenerating ? (
                  <>
                    <Sparkles className="mr-2 h-5 w-5 animate-pulse" />
                    Analyzing Portfolio...
                  </>
                ) : (
                  <>
                    <Sparkles className="mr-2 h-5 w-5" />
                    Generate Investment Plan
                  </>
                )}
              </Button>

              {/* Inputs Summary Grid */}
              <div className="grid grid-cols-2 gap-4 p-4 bg-muted/50 rounded-lg">
                <div>
                  <p className="text-xs text-muted-foreground">Strategy</p>
                  <p className="text-sm font-medium capitalize">
                    {strategyType.replace(/_/g, " ")}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Risk Level</p>
                  <p className="text-sm font-medium capitalize">{riskLevel}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Time Horizon</p>
                  <p className="text-sm font-medium">{timeHorizon} years</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">New Capital</p>
                  <p className="text-sm font-medium">
                    ${availableToInvest.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">
                    Monthly Deposits
                  </p>
                  <p className="text-sm font-medium">${monthlyDeposits}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground">Positions</p>
                  <p className="text-sm font-medium">
                    {portfolio.holdings.length} holdings +{" "}
                    {tickersToResearch.length} to research
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* AI Results Area */}
          {/* AI Results Area */}
          <AiPlanResults
            result={intakeResult}
            isGenerating={isGenerating}
            planGenerated={planGenerated}
          />
        </div>
      </div>
    </div>
  );
}
