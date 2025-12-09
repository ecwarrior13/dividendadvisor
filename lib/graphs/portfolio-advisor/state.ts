// lib/graphs/portfolioAdvisor/state.ts
import * as z from "zod";

/**
 * Domain enums / types used across nodes
 */

export const StrategyTypeEnum = z.enum([
    "dividend_growth",
    "high_yield",
    "balanced",
    "total_return",
]);

export type StrategyType = z.infer<typeof StrategyTypeEnum>;

export const RiskToleranceEnum = z.enum(["low", "moderate", "high"]);
export type RiskTolerance = z.infer<typeof RiskToleranceEnum>;

export const HoldingInputSchema = z.object({
    symbol: z.string(),
    shares: z.number(),
    avgCost: z.number().optional(),
});

export type HoldingInput = z.infer<typeof HoldingInputSchema>;

export const CurrentHoldingSchema = z.object({
    ticker: z.string(),
    shares: z.number(),
    cost_basis: z.number().nullable(),
    sector: z.string().optional(),
    current_price: z.number().optional(),
    current_value: z.number().optional(),
});

export type CurrentHolding = z.infer<typeof CurrentHoldingSchema>;

export const UniverseSchema = z.object({
    allowed_tickers: z.array(z.string()),
    excluded_tickers: z.array(z.string()),
});
export type Universe = z.infer<typeof UniverseSchema>;

export const PortfolioGoalSchema = z.object({
    strategy_type: StrategyTypeEnum,
    risk_tolerance: RiskToleranceEnum,
    time_horizon_years: z.number().nullable(),
    notes: z.string(),
});
export type PortfolioGoal = z.infer<typeof PortfolioGoalSchema>;

export const ConstraintsSchema = z.object({
    max_position_pct: z.number(),       // 0–1
    max_sector_pct: z.number(),         // 0–1
    allow_fractional_shares: z.boolean(),
    min_cash_reserve_pct: z.number(),   // 0–1
});
export type Constraints = z.infer<typeof ConstraintsSchema>;

export const CashSchema = z.object({
    starting_cash: z.number(),
    monthly_deposit: z.number(),
    available_to_invest: z.number(),
});
export type Cash = z.infer<typeof CashSchema>;

export const DebugSchema = z.object({
    trace: z.array(z.string()),
});
export type Debug = z.infer<typeof DebugSchema>;

/**
 * Full Intake Planner state schema
 *
 * Includes:
 * - Raw inputs from UI
 * - Normalized fields shared with downstream nodes
 */


// LLM goal inference schema (new)
export const LlmGoalInferenceSchema = z.object({
    strategy_type: StrategyTypeEnum,
    risk_tolerance: RiskToleranceEnum,
    time_horizon_years: z.number().nullable(),
    reasoning: z.string(), // why the LLM chose these
});
export type LlmGoalInference = z.infer<typeof LlmGoalInferenceSchema>;



export type IntakePlannerStateType = z.infer<typeof IntakePlannerState>;


// --- Metrics per ticker, driven by CompanyOverview fields ---
// You can trim this down later if you want fewer fields.

export const TickerMetricsSchema = z.object({
    ticker: z.string(),
    name: z.string(),
    sector: z.string().nullable(),
    industry: z.string().nullable(),

    market_cap: z.number().nullable(),
    pe_ratio: z.number().nullable(),
    peg_ratio: z.number().nullable(),
    price_to_book: z.number().nullable(),
    price_to_sales_ttm: z.number().nullable(),

    eps: z.number().nullable(),
    profit_margin: z.number().nullable(),
    return_on_equity: z.number().nullable(),
    return_on_assets: z.number().nullable(),

    revenue_growth_yoy: z.number().nullable(),
    earnings_growth_yoy: z.number().nullable(),

    dividend_yield: z.number().nullable(),
    dividend_per_share: z.number().nullable(),
    payout_ratio: z.number().nullable(),

    analyst_consensus: z.string().nullable(),
    analyst_target_price: z.number().nullable(),

    beta: z.number().nullable(),
    week52_high: z.number().nullable(),
    week52_low: z.number().nullable(),

    data_age: z.string().nullable(),
});

export type TickerMetrics = z.infer<typeof TickerMetricsSchema>;

export const MetricsSchema = z.object({
    by_ticker: z.record(z.string(), TickerMetricsSchema),
    // Optional: preformatted summaries for LLM prompts / UI
    summaries_by_ticker: z.record(z.string(), z.string()).optional(),
});

export type Metrics = z.infer<typeof MetricsSchema>;
// --- Dividend Growth Strategy Scores ---

export const DividendGrowthScoreSchema = z.object({
    ticker: z.string(),
    name: z.string(),

    // Overall normalized 0–100 score
    total_score: z.number(),

    // Sub-scores (0–100 each)
    yield_score: z.number(),
    growth_score: z.number(),
    safety_score: z.number(),
    valuation_score: z.number(),

    // Key metrics used
    dividend_yield: z.number().nullable(),
    dividend_per_share: z.number().nullable(),
    payout_ratio: z.number().nullable(),
    revenue_growth_yoy: z.number().nullable(),
    earnings_growth_yoy: z.number().nullable(),
    pe_ratio: z.number().nullable(),

    // Optional flags or comments
    flags: z.array(z.string()).optional(),
    notes: z.string().optional(),
});

export type DividendGrowthScore = z.infer<typeof DividendGrowthScoreSchema>;

export const DividendGrowthStrategySchema = z.object({
    scores_by_ticker: z.record(z.string(), DividendGrowthScoreSchema),
    ranking: z.array(z.string()), // tickers sorted by total_score desc
});

export type DividendGrowthStrategy = z.infer<
    typeof DividendGrowthStrategySchema
>;

// --- Risk Manager Output ---

export const RiskPerTickerSchema = z.object({
    ticker: z.string(),
    name: z.string().optional(),
    sector: z.string().nullable(),

    current_weight_pct: z.number().nullable(), // 0–100
    max_weight_pct: z.number().nullable(),     // 0–100
    over_max: z.boolean(),

    // How much headroom (positive = room to add, negative = already over)
    headroom_pct: z.number().nullable(),       // 0–100 or negative

    // For candidates: whether we should avoid adding more this month
    restrict_additional_buys: z.boolean().optional(),
});

export type RiskPerTicker = z.infer<typeof RiskPerTickerSchema>;

export const RiskPerSectorSchema = z.object({
    sector: z.string(),
    current_weight_pct: z.number().nullable(), // 0–100
    max_weight_pct: z.number().nullable(),     // 0–100
    over_max: z.boolean(),
    headroom_pct: z.number().nullable(),
});

export type RiskPerSector = z.infer<typeof RiskPerSectorSchema>;

export const RiskAnalysisSchema = z.object({
    per_ticker: z.record(z.string(), RiskPerTickerSchema),
    per_sector: z.record(z.string(), RiskPerSectorSchema),

    // tickers that are considered "ok to add" from a concentration perspective
    allowed_candidate_tickers: z.array(z.string()),

    // simple adjustment suggestions in plain text
    suggestions: z.array(z.string()),

    // optional: direct copy of the maxes used
    max_position_pct_used: z.number().nullable(),
    max_sector_pct_used: z.number().nullable(),
});

export type RiskAnalysis = z.infer<typeof RiskAnalysisSchema>;
// --- Allocation Plan (output of allocator agent) ---

export const AllocationPerTickerSchema = z.object({
    ticker: z.string(),
    name: z.string().optional(),

    // Planned additional amount to invest
    planned_investment_dollars: z.number(), // >= 0

    // These help your UI / explainer node later
    current_weight_pct: z.number().nullable(),      // from risk_analysis
    est_final_weight_pct: z.number().nullable(),    // rough estimate

    // Derived "target" weight within this allocation cycle (0–100 among chosen names)
    target_cycle_weight_pct: z.number(), // e.g. 0–40% of this month’s new money

    // Whether allocator actually used this ticker in the plan
    used_in_plan: z.boolean(),

    // Why we did or did not allocate
    reason: z.string().optional(),
});

export type AllocationPerTicker = z.infer<
    typeof AllocationPerTickerSchema
>;

export const AllocationPlanSchema = z.object({
    total_investable_cash: z.number(), // starting cash this cycle
    reserved_cash: z.number(),         // held back per minCashReservedPct
    cash_available_to_invest: z.number(), // total_investable_cash - reserved
    cash_allocated: z.number(),        // sum of planned_investment_dollars
    cash_leftover: z.number(),         // cash_available_to_invest - cash_allocated

    per_ticker: z.record(
        z.string(),
        AllocationPerTickerSchema
    ),
    ordered_tickers: z.array(z.string()), // order we considered / allocated in

    // Optional: how many top candidates we considered (N)
    candidates_considered: z.number().optional(),
});

export type AllocationPlan = z.infer<typeof AllocationPlanSchema>;


/**
 * Full Intake Planner state schema stays at bottom
 */
export const IntakePlannerState = z.object({
    // ---- Raw UI-style inputs ----
    portfolioGoalInput: z.string().optional(),
    strategyTypeInput: z.string().optional(),
    riskLevelInput: z.string().optional(),
    timeHorizonInput: z.string().optional(),

    startingCashInput: z.number().optional(),
    monthlyDepositsInput: z.number().optional(),

    maxPositionPctInput: z.number().optional(),        // 0–100
    maxSectorPctInput: z.number().optional(),          // 0–100
    minCashReservedPctInput: z.number().optional(),    // 0–100
    allowFractionalInput: z.boolean().optional(),

    tickersToResearchInput: z.array(z.string()).optional(),
    notesInput: z.string().optional(),

    holdingsInput: z.array(HoldingInputSchema).optional(),

    // ---- Normalized, graph-wide fields ----
    portfolio_goal: PortfolioGoalSchema.optional(),
    constraints: ConstraintsSchema.optional(),
    cash: CashSchema.optional(),
    universe: UniverseSchema.optional(),
    current_holdings: z.array(CurrentHoldingSchema).optional(),

    // NEW: LLM-refined understanding of the goal (optional)
    llm_goal_inference: LlmGoalInferenceSchema.optional(),
    // NEW: metrics slice, populated by data_metrics node
    metrics: MetricsSchema.optional(),
    // NEW: dividend growth strategy output from strategy_dividend_growth node
    strategy_dividend_growth: DividendGrowthStrategySchema.optional(),
    // NEW: risk & concentration analysis
    risk_analysis: RiskAnalysisSchema.optional(),
    // NEW: allocator output
    allocation_plan: AllocationPlanSchema.optional(),

    debug: DebugSchema.optional(),
});