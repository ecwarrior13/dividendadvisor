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
  // NEW: LLM goal interpreter
  llm_goal_inference?: {
    strategy_type:
      | "dividend_growth"
      | "high_yield"
      | "balanced"
      | "total_return";
    risk_tolerance: "low" | "moderate" | "high";
    time_horizon_years: number | null;
    reasoning: string;
  } | null;
  metrics?: {
    by_ticker: Record<
      string,
      {
        ticker: string;
        name: string;
        sector: string | null;
        industry: string | null;
        market_cap: number | null;
        pe_ratio: number | null;
        peg_ratio: number | null;
        price_to_book: number | null;
        price_to_sales_ttm: number | null;
        eps: number | null;
        profit_margin: number | null;
        return_on_equity: number | null;
        return_on_assets: number | null;
        revenue_growth_yoy: number | null;
        earnings_growth_yoy: number | null;
        dividend_yield: number | null;
        dividend_per_share: number | null;
        analyst_consensus: string | null;
        analyst_target_price: number | null;
        beta: number | null;
        week52_high: number | null;
        week52_low: number | null;
        data_age: string | null;
      }
    >;
    summaries_by_ticker?: Record<string, string>;
  } | null;
  strategy_dividend_growth?: {
    scores_by_ticker: Record<
      string,
      {
        ticker: string;
        name: string;
        total_score: number;
        yield_score: number;
        growth_score: number;
        safety_score: number;
        valuation_score: number;
        dividend_yield: number | null;
        dividend_per_share: number | null;
        payout_ratio: number | null;
        revenue_growth_yoy: number | null;
        earnings_growth_yoy: number | null;
        pe_ratio: number | null;
        flags?: string[];
        notes?: string;
      }
    >;
    ranking: string[];
  } | null;
  risk_analysis?: {
    per_ticker: Record<
      string,
      {
        ticker: string;
        name?: string;
        sector: string | null;
        current_weight_pct: number | null;
        max_weight_pct: number | null;
        over_max: boolean;
        headroom_pct: number | null;
        restrict_additional_buys?: boolean;
      }
    >;
    per_sector: Record<
      string,
      {
        sector: string;
        current_weight_pct: number | null;
        max_weight_pct: number | null;
        over_max: boolean;
        headroom_pct: number | null;
      }
    >;
    allowed_candidate_tickers: string[];
    suggestions: string[];
    max_position_pct_used: number | null;
    max_sector_pct_used: number | null;
  } | null;
  allocation_plan?: {
    total_investable_cash: number;
    reserved_cash: number;
    cash_available_to_invest: number;
    cash_allocated: number;
    cash_leftover: number;
    per_ticker: Record<
      string,
      {
        ticker: string;
        name?: string;
        planned_investment_dollars: number;
        current_weight_pct: number | null;
        est_final_weight_pct: number | null;
        target_cycle_weight_pct: number;
        used_in_plan: boolean;
        reason?: string;
      }
    >;
    ordered_tickers: string[];
    candidates_considered?: number;
  } | null;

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
    llm_goal_inference,
    metrics,
    strategy_dividend_growth,
    risk_analysis,
    allocation_plan,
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
        {llm_goal_inference && (
          <div className="bg-card rounded-lg p-3 border border-dashed border-blue-300/60 mt-2">
            <p className="text-xs font-semibold text-blue-600 dark:text-blue-300 mb-1">
              LLM Goal Interpretation (Step 1a)
            </p>
            <p className="text-[11px] text-muted-foreground mb-1">
              Strategy:{" "}
              <span className="font-semibold">
                {llm_goal_inference.strategy_type.replace(/_/g, " ")}
              </span>{" "}
              · Risk:{" "}
              <span className="font-semibold">
                {llm_goal_inference.risk_tolerance}
              </span>
              {llm_goal_inference.time_horizon_years && (
                <>
                  {" "}
                  · Horizon:{" "}
                  <span className="font-semibold">
                    {llm_goal_inference.time_horizon_years} years
                  </span>
                </>
              )}
            </p>
            <p className="text-[11px] text-muted-foreground">
              {llm_goal_inference.reasoning}
            </p>
          </div>
        )}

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
        {metrics && metrics.by_ticker && (
          <div className="bg-card rounded-lg p-4 border border-border space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground">
                Ticker Fundamentals (data_metrics)
              </p>
              <span className="text-xs text-muted-foreground">
                {Object.keys(metrics.by_ticker).length} tickers loaded
              </span>
            </div>
            <div className="flex flex-wrap gap-2 mt-2">
              {Object.values(metrics.by_ticker).map((m) => (
                <div
                  key={m.ticker}
                  className="border border-border rounded-md px-3 py-2 text-xs space-y-1 bg-background/60"
                >
                  <div className="font-semibold">
                    {m.ticker} · {m.name}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Sector: {m.sector ?? "N/A"} · PE:{" "}
                    {m.pe_ratio != null ? m.pe_ratio.toFixed(1) : "N/A"} ·
                    Yield:{" "}
                    {m.dividend_yield != null
                      ? `${(m.dividend_yield * 100).toFixed(2)}%`
                      : "N/A"}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Growth (YoY): Rev{" "}
                    {m.revenue_growth_yoy != null
                      ? `${(m.revenue_growth_yoy * 100).toFixed(1)}%`
                      : "N/A"}
                    , EPS{" "}
                    {m.earnings_growth_yoy != null
                      ? `${(m.earnings_growth_yoy * 100).toFixed(1)}%`
                      : "N/A"}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Analysts: {m.analyst_consensus ?? "N/A"} · Target:{" "}
                    {m.analyst_target_price != null
                      ? `$${m.analyst_target_price.toFixed(2)}`
                      : "N/A"}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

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
        {strategy_dividend_growth &&
          strategy_dividend_growth.ranking.length > 0 && (
            <div className="bg-card rounded-lg p-4 border border-border space-y-3">
              <div className="flex items-center justify-between">
                <p className="text-sm font-medium text-foreground">
                  Dividend Growth Strategy – Ranking
                </p>
                <span className="text-xs text-muted-foreground">
                  Top {Math.min(5, strategy_dividend_growth.ranking.length)} of{" "}
                  {strategy_dividend_growth.ranking.length} tickers
                </span>
              </div>
              <div className="space-y-2">
                {strategy_dividend_growth.ranking
                  .slice(0, 5)
                  .map((ticker, idx) => {
                    const s = strategy_dividend_growth.scores_by_ticker[ticker];
                    if (!s) return null;
                    return (
                      <div
                        key={ticker}
                        className="flex items-start justify-between border border-border rounded-md px-3 py-2 text-xs bg-background/60"
                      >
                        <div className="space-y-1">
                          <div className="font-semibold">
                            #{idx + 1} {s.ticker} · {s.name}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Total: {s.total_score.toFixed(1)} · Yield:{" "}
                            {s.dividend_yield != null
                              ? `${(s.dividend_yield * 100).toFixed(2)}%`
                              : "n/a"}{" "}
                            · Payout:{" "}
                            {s.payout_ratio != null
                              ? `${(s.payout_ratio * 100).toFixed(1)}%`
                              : "n/a"}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Growth: rev{" "}
                            {s.revenue_growth_yoy != null
                              ? `${(s.revenue_growth_yoy * 100).toFixed(1)}%`
                              : "n/a"}
                            , eps{" "}
                            {s.earnings_growth_yoy != null
                              ? `${(s.earnings_growth_yoy * 100).toFixed(1)}%`
                              : "n/a"}
                            , PE{" "}
                            {s.pe_ratio != null ? s.pe_ratio.toFixed(1) : "n/a"}
                          </div>
                        </div>
                        <div className="text-right text-[11px] text-muted-foreground">
                          {s.flags &&
                            s.flags.map((f) => <div key={f}>⚠ {f}</div>)}
                        </div>
                      </div>
                    );
                  })}
              </div>
            </div>
          )}
        {risk_analysis && (
          <div className="bg-card rounded-lg p-4 border border-border space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground">
                Risk & Concentration Summary
              </p>
              <span className="text-xs text-muted-foreground">
                Max stock:{" "}
                {risk_analysis.max_position_pct_used != null
                  ? `${risk_analysis.max_position_pct_used.toFixed(1)}%`
                  : "n/a"}{" "}
                · Max sector:{" "}
                {risk_analysis.max_sector_pct_used != null
                  ? `${risk_analysis.max_sector_pct_used.toFixed(1)}%`
                  : "n/a"}
              </span>
            </div>

            {/* Suggestions */}
            {risk_analysis.suggestions.length > 0 && (
              <ul className="text-xs text-muted-foreground list-disc pl-4 space-y-1">
                {risk_analysis.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            )}

            {/* Overweight tickers */}
            <div className="space-y-1">
              <p className="text-xs font-medium text-foreground">
                Overweight Positions
              </p>
              <div className="flex flex-wrap gap-2">
                {Object.values(risk_analysis.per_ticker)
                  .filter((t) => t.over_max)
                  .map((t) => (
                    <div
                      key={t.ticker}
                      className="border border-destructive/40 bg-destructive/5 rounded-md px-2 py-1 text-[11px]"
                    >
                      {t.ticker}{" "}
                      {t.current_weight_pct != null &&
                        t.max_weight_pct != null && (
                          <>
                            · {t.current_weight_pct.toFixed(1)}% /{" "}
                            {t.max_weight_pct.toFixed(1)}%
                          </>
                        )}
                    </div>
                  ))}
                {Object.values(risk_analysis.per_ticker).every(
                  (t) => !t.over_max
                ) && (
                  <span className="text-[11px] text-muted-foreground">
                    No positions currently above max allocation.
                  </span>
                )}
              </div>
            </div>
          </div>
        )}
        {/* Allocator: What to Buy This Cycle */}
        {allocation_plan && (
          <div className="bg-card rounded-lg p-4 border border-border space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground flex items-center gap-2">
                <Wallet className="h-4 w-4 text-emerald-500" />
                Allocation Plan (allocator_node)
              </p>
              <span className="text-xs text-muted-foreground">
                Cash to invest:{" "}
                <span className="font-semibold">
                  {formatCurrency(allocation_plan.cash_available_to_invest)}
                </span>{" "}
                · Allocated:{" "}
                <span className="font-semibold">
                  {formatCurrency(allocation_plan.cash_allocated)}
                </span>{" "}
                · Leftover:{" "}
                <span className="font-semibold">
                  {formatCurrency(allocation_plan.cash_leftover)}
                </span>
              </span>
            </div>

            <Separator />

            {/* Summary row */}
            <div className="text-xs text-muted-foreground space-y-1">
              <p>
                Total starting cash this cycle:{" "}
                <span className="font-semibold">
                  {formatCurrency(allocation_plan.total_investable_cash)}
                </span>
              </p>
              <p>
                Reserved cash (min reserve):{" "}
                <span className="font-semibold">
                  {formatCurrency(allocation_plan.reserved_cash)}
                </span>
              </p>
              {typeof allocation_plan.candidates_considered === "number" && (
                <p>
                  Candidates considered:{" "}
                  <span className="font-semibold">
                    {allocation_plan.candidates_considered}
                  </span>
                </p>
              )}
            </div>

            {/* Planned buys */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-foreground">
                Planned Buys
              </p>
              {allocation_plan.ordered_tickers.filter((ticker) => {
                const p = allocation_plan.per_ticker[ticker];
                return p && p.used_in_plan && p.planned_investment_dollars > 0;
              }).length > 0 ? (
                <div className="space-y-2">
                  {allocation_plan.ordered_tickers.map((ticker) => {
                    const p = allocation_plan.per_ticker[ticker];
                    if (
                      !p ||
                      !p.used_in_plan ||
                      p.planned_investment_dollars <= 0
                    ) {
                      return null;
                    }

                    return (
                      <div
                        key={ticker}
                        className="flex items-start justify-between border border-border rounded-md px-3 py-2 text-xs bg-background/60"
                      >
                        <div className="space-y-1">
                          <div className="font-semibold">
                            {p.ticker} · {p.name ?? p.ticker}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            Allocate{" "}
                            <span className="font-semibold">
                              {formatCurrency(p.planned_investment_dollars)}
                            </span>{" "}
                            this cycle · Target slice:{" "}
                            <span className="font-semibold">
                              {p.target_cycle_weight_pct.toFixed(1)}%
                            </span>
                          </div>
                          {p.current_weight_pct != null && (
                            <div className="text-[11px] text-muted-foreground">
                              Current weight: {p.current_weight_pct.toFixed(1)}%
                              {p.est_final_weight_pct != null && (
                                <>
                                  {" "}
                                  · Est. after buy:{" "}
                                  {p.est_final_weight_pct.toFixed(1)}%
                                </>
                              )}
                            </div>
                          )}
                          {p.reason && (
                            <div className="text-[11px] text-muted-foreground">
                              {p.reason}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No tickers selected for new buys this cycle based on scores
                  and risk constraints.
                </p>
              )}
            </div>

            {/* Skipped / constrained tickers */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-foreground">
                Skipped / Constrained Tickers
              </p>
              {allocation_plan.ordered_tickers.filter((ticker) => {
                const p = allocation_plan.per_ticker[ticker];
                return (
                  p && (!p.used_in_plan || p.planned_investment_dollars <= 0)
                );
              }).length > 0 ? (
                <div className="flex flex-wrap gap-2">
                  {allocation_plan.ordered_tickers.map((ticker) => {
                    const p = allocation_plan.per_ticker[ticker];
                    if (
                      !p ||
                      (p.used_in_plan && p.planned_investment_dollars > 0)
                    ) {
                      return null;
                    }

                    return (
                      <div
                        key={ticker}
                        className="border border-border rounded-md px-2 py-1 text-[11px] bg-muted/60"
                      >
                        <span className="font-semibold">{p.ticker}</span>
                        {p.reason && (
                          <span className="ml-1 text-muted-foreground">
                            – {p.reason}
                          </span>
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">
                  No tickers were skipped for risk or ticket-size reasons.
                </p>
              )}
            </div>
          </div>
        )}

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
