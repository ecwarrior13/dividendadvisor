// components/advisor/ai-plan-results.tsx
// Component to display AI Investment Plan results from LangGraph
"use client";

import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import {
  Sparkles,
  Target,
  Shield,
  Zap,
  CheckCircle2,
  AlertTriangle,
  Loader2,
  ChevronRight,
  PieChart,
  DollarSign,
  Clock,
  FileText,
} from "lucide-react";
import type { SerializableInvestmentPlanState } from "@/app/actions/investment-plan-action";

// ==========================================
// Props
// ==========================================

interface AIPlanResultsProps {
  state: SerializableInvestmentPlanState | null;
  isLoading: boolean;
  error?: string | null;
  onViewDetails?: () => void;
  onExportPDF?: () => void;
}

// ==========================================
// Helper Components
// ==========================================

function LoadingState() {
  return (
    <Card className="border-2 border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-16 text-center">
        <div className="rounded-full bg-primary/10 p-4 mb-4">
          <Loader2 className="h-8 w-8 text-primary animate-spin" />
        </div>
        <h3 className="text-lg font-medium mb-2">Analyzing Portfolio...</h3>
        <p className="text-sm text-muted-foreground max-w-sm">
          Our AI agents are processing your portfolio data and preferences.
        </p>
        <div className="mt-6 w-full max-w-xs">
          <div className="flex items-center justify-between text-xs text-muted-foreground mb-2">
            <span>Processing</span>
            <span>Intake Planner</span>
          </div>
          <Progress value={33} className="h-2" />
        </div>
      </CardContent>
    </Card>
  );
}

function EmptyState() {
  return (
    <Card className="border-2 border-dashed">
      <CardContent className="flex flex-col items-center justify-center py-16 text-center">
        <div className="rounded-full bg-muted p-4 mb-4">
          <Sparkles className="h-8 w-8 text-muted-foreground" />
        </div>
        <h3 className="text-lg font-medium mb-2">AI Analysis Results</h3>
        <p className="text-sm text-muted-foreground max-w-sm">
          Configure your preferences on the left, then click "Generate
          Investment Plan" to receive personalized recommendations.
        </p>
      </CardContent>
    </Card>
  );
}

function ErrorState({ error }: { error: string }) {
  return (
    <Card className="border-2 border-destructive/50 bg-destructive/5">
      <CardContent className="flex flex-col items-center justify-center py-12 text-center">
        <div className="rounded-full bg-destructive/10 p-4 mb-4">
          <AlertTriangle className="h-8 w-8 text-destructive" />
        </div>
        <h3 className="text-lg font-medium mb-2 text-destructive">
          Analysis Failed
        </h3>
        <p className="text-sm text-muted-foreground max-w-sm mb-4">{error}</p>
        <Button variant="outline" size="sm">
          Try Again
        </Button>
      </CardContent>
    </Card>
  );
}

// ==========================================
// Intake Planner Results Section
// ==========================================

function IntakePlannerResults({
  state,
}: {
  state: SerializableInvestmentPlanState;
}) {
  const { portfolio_goal, constraints, cash, current_holdings, universe } =
    state;

  if (!portfolio_goal) {
    return null;
  }

  const strategyLabels: Record<string, string> = {
    dividend_growth: "Dividend Growth",
    aggressive_growth: "Aggressive Growth",
    value: "Value Investing",
    balanced: "Balanced",
    high_yield: "High Yield",
    total_return: "Total Return",
  };

  const riskColors: Record<string, string> = {
    low: "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400",
    moderate:
      "bg-yellow-100 text-yellow-700 dark:bg-yellow-900/30 dark:text-yellow-400",
    high: "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400",
  };

  return (
    <div className="space-y-4">
      {/* Strategy & Goals */}
      <div className="bg-card rounded-lg p-4 border border-border">
        <div className="flex items-start gap-3">
          <div className="rounded-full bg-primary/10 p-2">
            <Target className="h-4 w-4 text-primary" />
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-2 mb-2">
              <p className="text-sm font-medium text-foreground">
                Investment Strategy
              </p>
              <Badge variant="outline">
                {strategyLabels[portfolio_goal.strategy_type] ||
                  portfolio_goal.strategy_type}
              </Badge>
              <Badge className={riskColors[portfolio_goal.risk_tolerance]}>
                {portfolio_goal.risk_tolerance.charAt(0).toUpperCase() +
                  portfolio_goal.risk_tolerance.slice(1)}{" "}
                Risk
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {portfolio_goal.notes}
            </p>
            {portfolio_goal.time_horizon_years && (
              <div className="flex items-center gap-1 mt-2 text-xs text-muted-foreground">
                <Clock className="h-3 w-3" />
                {portfolio_goal.time_horizon_years} year time horizon
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Capital Summary */}
      {cash && (
        <div className="bg-card rounded-lg p-4 border border-border">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-green-100 dark:bg-green-900/30 p-2">
              <DollarSign className="h-4 w-4 text-green-600 dark:text-green-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground mb-2">
                Capital Analysis
              </p>
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Starting Cash</p>
                  <p className="font-semibold">
                    ${cash.starting_cash.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">
                    Monthly Deposits
                  </p>
                  <p className="font-semibold">
                    ${cash.monthly_deposits.toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">
                    Available to Invest
                  </p>
                  <p className="font-semibold text-green-600">
                    ${cash.available_to_invest.toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Constraints */}
      {constraints && (
        <div className="bg-card rounded-lg p-4 border border-border">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-blue-100 dark:bg-blue-900/30 p-2">
              <Shield className="h-4 w-4 text-blue-600 dark:text-blue-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground mb-2">
                Portfolio Constraints
              </p>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Max Position</span>
                  <span className="font-medium">
                    {constraints.max_position_pct}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Max Sector</span>
                  <span className="font-medium">
                    {constraints.max_sector_pct}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Cash Reserve</span>
                  <span className="font-medium">
                    {constraints.min_cash_reserve_pct}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Fractional</span>
                  <span className="font-medium">
                    {constraints.allow_fractional_shares ? "Yes" : "No"}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Holdings Summary */}
      {current_holdings && current_holdings.length > 0 && (
        <div className="bg-card rounded-lg p-4 border border-border">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-purple-100 dark:bg-purple-900/30 p-2">
              <PieChart className="h-4 w-4 text-purple-600 dark:text-purple-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground mb-2">
                Analyzed Holdings ({current_holdings.length})
              </p>
              <div className="flex flex-wrap gap-1">
                {current_holdings.slice(0, 10).map((holding) => (
                  <Badge
                    key={holding.ticker}
                    variant="secondary"
                    className="text-xs"
                  >
                    {holding.ticker}
                  </Badge>
                ))}
                {current_holdings.length > 10 && (
                  <Badge variant="outline" className="text-xs">
                    +{current_holdings.length - 10} more
                  </Badge>
                )}
              </div>
              <div className="mt-3 pt-3 border-t border-border grid grid-cols-2 gap-3 text-sm">
                <div>
                  <p className="text-muted-foreground text-xs">Total Value</p>
                  <p className="font-semibold">
                    $
                    {current_holdings
                      .reduce((sum, h) => sum + (h.current_value || 0), 0)
                      .toLocaleString()}
                  </p>
                </div>
                <div>
                  <p className="text-muted-foreground text-xs">Annual Income</p>
                  <p className="font-semibold text-green-600">
                    $
                    {current_holdings
                      .reduce((sum, h) => sum + (h.annual_income || 0), 0)
                      .toLocaleString()}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Research Universe */}
      {universe && universe.allowed_tickers.length > 0 && (
        <div className="bg-card rounded-lg p-4 border border-border">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-orange-100 dark:bg-orange-900/30 p-2">
              <Zap className="h-4 w-4 text-orange-600 dark:text-orange-500" />
            </div>
            <div className="flex-1">
              <p className="text-sm font-medium text-foreground mb-2">
                Research Universe ({universe.allowed_tickers.length} tickers)
              </p>
              <div className="flex flex-wrap gap-1">
                {universe.allowed_tickers.map((ticker) => (
                  <Badge key={ticker} variant="outline" className="text-xs">
                    {ticker}
                  </Badge>
                ))}
              </div>
              {universe.excluded_tickers.length > 0 && (
                <div className="mt-2 text-xs text-muted-foreground">
                  Excluded: {universe.excluded_tickers.join(", ")}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ==========================================
// Debug Trace Section
// ==========================================

function DebugTraceSection({
  traces,
}: {
  traces: SerializableInvestmentPlanState["debug_trace"];
}) {
  if (!traces || traces.length === 0) return null;

  return (
    <div className="mt-4 pt-4 border-t border-border">
      <details className="text-xs">
        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
          Debug Trace ({traces.length} entries)
        </summary>
        <div className="mt-2 space-y-1 bg-muted/50 rounded p-2 font-mono">
          {traces.map((trace, i) => (
            <div key={i} className="flex gap-2">
              <span className="text-muted-foreground">[{trace.agent_id}]</span>
              <span>{trace.message}</span>
            </div>
          ))}
        </div>
      </details>
    </div>
  );
}

// ==========================================
// Main Component
// ==========================================

export function AIPlanResults({
  state,
  isLoading,
  error,
  onViewDetails,
  onExportPDF,
}: AIPlanResultsProps) {
  // Determine what to show
  if (isLoading) {
    return <LoadingState />;
  }

  if (error) {
    return <ErrorState error={error} />;
  }

  if (!state || !state.portfolio_goal) {
    return <EmptyState />;
  }

  // Check which agents have completed
  const hasIntakePlan = !!state.portfolio_goal;
  const hasFundamentals = state.fundamentals_analysis.length > 0;
  const hasRiskAnalysis = !!state.risk_analysis;
  const hasRecommendations = state.recommendations.length > 0;
  const hasFinalPlan = !!state.investment_plan;

  return (
    <Card className="border-2 border-primary/50 bg-primary/5">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-primary flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            AI Investment Analysis
          </CardTitle>
          <Badge variant="default" className="bg-primary">
            {hasFinalPlan ? "Complete" : "In Progress"}
          </Badge>
        </div>
        <CardDescription>
          Multi-agent analysis of your portfolio and investment goals
        </CardDescription>

        {/* Progress Indicators */}
        <div className="flex items-center gap-2 mt-3">
          <div
            className={`flex items-center gap-1 text-xs ${
              hasIntakePlan ? "text-green-600" : "text-muted-foreground"
            }`}
          >
            <CheckCircle2 className="h-3 w-3" />
            Intake
          </div>
          <ChevronRight className="h-3 w-3 text-muted-foreground" />
          <div
            className={`flex items-center gap-1 text-xs ${
              hasFundamentals ? "text-green-600" : "text-muted-foreground"
            }`}
          >
            {hasFundamentals ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : (
              <div className="h-3 w-3 rounded-full border" />
            )}
            Fundamentals
          </div>
          <ChevronRight className="h-3 w-3 text-muted-foreground" />
          <div
            className={`flex items-center gap-1 text-xs ${
              hasRiskAnalysis ? "text-green-600" : "text-muted-foreground"
            }`}
          >
            {hasRiskAnalysis ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : (
              <div className="h-3 w-3 rounded-full border" />
            )}
            Risk
          </div>
          <ChevronRight className="h-3 w-3 text-muted-foreground" />
          <div
            className={`flex items-center gap-1 text-xs ${
              hasFinalPlan ? "text-green-600" : "text-muted-foreground"
            }`}
          >
            {hasFinalPlan ? (
              <CheckCircle2 className="h-3 w-3" />
            ) : (
              <div className="h-3 w-3 rounded-full border" />
            )}
            Plan
          </div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Intake Planner Results */}
        {hasIntakePlan && <IntakePlannerResults state={state} />}

        {/* Future: Fundamentals Analysis Results */}
        {/* Future: Risk Analysis Results */}
        {/* Future: Recommendations */}
        {/* Future: Final Plan */}

        {/* Debug Trace */}
        <DebugTraceSection traces={state.debug_trace} />

        {/* Action Buttons */}
        <div className="flex gap-3 pt-4 border-t border-border">
          <Button
            className="flex-1"
            onClick={onViewDetails}
            disabled={!hasFinalPlan}
          >
            <FileText className="mr-2 h-4 w-4" />
            View Detailed Plan
          </Button>
          <Button
            variant="outline"
            className="flex-1"
            onClick={onExportPDF}
            disabled={!hasFinalPlan}
          >
            Export as PDF
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
