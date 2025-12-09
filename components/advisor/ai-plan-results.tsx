import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Sparkles, Target, Wallet, ListChecks, Bug } from "lucide-react";

export type IntakePlannerResult = {
  ok: boolean;
  portfolio_goal?: {
    strategy_type:
      | "dividend_growth"
      | "high_yield"
      | "balanced"
      | "total_return";
    risk_tolerance: "low" | "moderate" | "high";
    time_horizon_years: number | null;
    notes: string;
  } | null;
  constraints?: {
    max_position_pct: number; // 0–1
    max_sector_pct: number; // 0–1
    allow_fractional_shares: boolean;
    min_cash_reserve_pct: number; // 0–1
  } | null;
  cash?: {
    starting_cash: number;
    monthly_deposit: number;
    available_to_invest: number;
  } | null;
  universe?: {
    allowed_tickers: string[];
    excluded_tickers: string[];
  } | null;
  current_holdings?: Array<{
    ticker: string;
    shares: number;
    cost_basis: number | null;
    sector?: string;
    current_price?: number;
    current_value?: number;
  }> | null;
  debug?: {
    trace: string[];
  } | null;
  error?: string;
};

interface AiPlanResultsProps {
  result: IntakePlannerResult | null;
  isGenerating: boolean;
  planGenerated: boolean;
}

const formatPercent = (value?: number | null) => {
  if (value === undefined || value === null) return "—";
  return `${(value * 100).toFixed(1)}%`;
};

const formatCurrency = (value?: number | null) => {
  if (value === undefined || value === null) return "—";
  return `$${value.toFixed(2)}`;
};

export function AiPlanResults({
  result,
  isGenerating,
  planGenerated,
}: AiPlanResultsProps) {
  // 1) Loading state
  if (isGenerating) {
    return (
      <Card className="border-2 border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-16 text-center gap-3">
          <div className="rounded-full bg-muted p-4 animate-pulse">
            <Sparkles className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium">Generating intake plan…</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            We’re normalizing your goal, constraints, cash, and ticker universe
            so downstream agents can make precise recommendations.
          </p>
        </CardContent>
      </Card>
    );
  }

  // 2) Empty / pre-run state
  if (!planGenerated || !result) {
    return (
      <Card className="border-2 border-dashed">
        <CardContent className="flex flex-col items-center justify-center py-16 text-center">
          <div className="rounded-full bg-muted p-4 mb-4">
            <Sparkles className="h-8 w-8 text-muted-foreground" />
          </div>
          <h3 className="text-lg font-medium mb-2">AI Analysis Results</h3>
          <p className="text-sm text-muted-foreground max-w-sm">
            Configure your preferences on the left, then click{" "}
            <span className="font-medium">“Generate Investment Plan”</span> to
            see how the AI normalizes your inputs into a portfolio plan.
          </p>
        </CardContent>
      </Card>
    );
  }

  // 3) Error state
  if (!result.ok) {
    return (
      <Card className="border-2 border-destructive/50 bg-destructive/5">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-destructive">
            <Bug className="h-5 w-5" />
            Intake Plan Error
          </CardTitle>
          <CardDescription>
            Something went wrong while running the intake_planner node.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-destructive">
            {result.error ?? "Unknown error from intake planner graph."}
          </p>
        </CardContent>
      </Card>
    );
  }

  const {
    portfolio_goal,
    constraints,
    cash,
    universe,
    current_holdings,
    debug,
  } = result;

  return (
    <Card className="border-2 border-primary/50 bg-primary/5">
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="text-primary flex items-center gap-2">
            <Sparkles className="h-5 w-5" />
            AI Intake Plan (Node: intake_planner)
          </CardTitle>
          <Badge variant="default" className="bg-primary">
            Plan Normalized
          </Badge>
        </div>
        <CardDescription>
          This is the structured state that will be passed to the next LangGraph
          agent nodes.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Goal & Strategy */}
        <div className="bg-card rounded-lg p-4 border border-border">
          <div className="flex items-start gap-3">
            <div className="rounded-full bg-blue-100 dark:bg-blue-900/30 p-2">
              <Target className="h-4 w-4 text-blue-600 dark:text-blue-400" />
            </div>
            <div className="flex-1 space-y-1">
              <p className="text-sm font-medium text-foreground">
                Portfolio Goal & Strategy
              </p>
              {portfolio_goal ? (
                <>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">
                    Strategy:{" "}
                    <span className="font-semibold">
                      {portfolio_goal.strategy_type.replace(/_/g, " ")}
                    </span>{" "}
                    · Risk:{" "}
                    <span className="font-semibold">
                      {portfolio_goal.risk_tolerance}
                    </span>
                    {portfolio_goal.time_horizon_years && (
                      <>
                        {" "}
                        · Horizon:{" "}
                        <span className="font-semibold">
                          {portfolio_goal.time_horizon_years} years
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {portfolio_goal.notes}
                  </p>
                </>
              ) : (
                <p className="text-sm text-muted-foreground">
                  No portfolio_goal returned from the intake planner.
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Cash & Constraints */}
        <div className="grid gap-4 md:grid-cols-2">
          <div className="bg-card rounded-lg p-4 border border-border">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-emerald-100 dark:bg-emerald-900/30 p-2">
                <Wallet className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
              </div>
              <div className="flex-1 space-y-1">
                <p className="text-sm font-medium text-foreground">
                  Cash Overview
                </p>
                {cash ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      Starting Cash:{" "}
                      <span className="font-semibold">
                        {formatCurrency(cash.starting_cash)}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Monthly Deposit:{" "}
                      <span className="font-semibold">
                        {formatCurrency(cash.monthly_deposit)}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Available to Invest:{" "}
                      <span className="font-semibold">
                        {formatCurrency(cash.available_to_invest)}
                      </span>
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No cash structure returned.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="bg-card rounded-lg p-4 border border-border">
            <div className="flex items-start gap-3">
              <div className="rounded-full bg-purple-100 dark:bg-purple-900/30 p-2">
                <ListChecks className="h-4 w-4 text-purple-600 dark:text-purple-400" />
              </div>
              <div className="flex-1 space-y-1">
                <p className="text-sm font-medium text-foreground">
                  Constraints
                </p>
                {constraints ? (
                  <>
                    <p className="text-xs text-muted-foreground">
                      Max Position:{" "}
                      <span className="font-semibold">
                        {formatPercent(constraints.max_position_pct)}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Max Sector:{" "}
                      <span className="font-semibold">
                        {formatPercent(constraints.max_sector_pct)}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Min Cash Reserve:{" "}
                      <span className="font-semibold">
                        {formatPercent(constraints.min_cash_reserve_pct)}
                      </span>
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Fractional Shares:{" "}
                      <span className="font-semibold">
                        {constraints.allow_fractional_shares
                          ? "Allowed"
                          : "Not allowed"}
                      </span>
                    </p>
                  </>
                ) : (
                  <p className="text-sm text-muted-foreground">
                    No constraints structure returned.
                  </p>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Universe & Holdings */}
        <div className="bg-card rounded-lg p-4 border border-border space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium text-foreground">
              Ticker Universe & Current Holdings
            </p>
            {universe && (
              <Badge variant="outline" className="text-xs">
                {universe.allowed_tickers.length} tickers ·{" "}
                {(current_holdings ?? []).length} holdings
              </Badge>
            )}
          </div>
          <Separator />
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">
              Allowed Tickers
            </p>
            {universe && universe.allowed_tickers.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {universe.allowed_tickers.map((t) => (
                  <Badge
                    key={t}
                    variant="secondary"
                    className="text-xs font-mono"
                  >
                    {t}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No allowed tickers returned. Check your input or graph config.
              </p>
            )}
          </div>
          <div className="space-y-2">
            <p className="text-xs font-semibold text-muted-foreground">
              Current Holdings
            </p>
            {current_holdings && current_holdings.length > 0 ? (
              <div className="flex flex-wrap gap-1">
                {current_holdings.map((h) => (
                  <Badge
                    key={h.ticker}
                    variant="outline"
                    className="text-xs font-mono"
                  >
                    {h.ticker} · {h.shares} sh
                    {h.cost_basis !== null && ` @ $${h.cost_basis.toFixed(2)}`}
                  </Badge>
                ))}
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No current holdings detected.
              </p>
            )}
          </div>
        </div>

        {/* Debug trace */}
        {debug && debug.trace && debug.trace.length > 0 && (
          <div className="bg-muted rounded-lg p-3 border border-border/60">
            <p className="text-xs font-semibold text-muted-foreground mb-2">
              Debug Trace
            </p>
            <ul className="space-y-1">
              {debug.trace.map((line, idx) => (
                <li
                  key={`${line}-${idx}`}
                  className="text-[11px] font-mono text-muted-foreground"
                >
                  • {line}
                </li>
              ))}
            </ul>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default AiPlanResults;
