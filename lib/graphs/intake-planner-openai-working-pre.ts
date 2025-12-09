// lib/graphs/portfolioAdvisor/intakePlanner.ts
import { StateGraph, START, END } from "@langchain/langgraph";
import type { RunnableConfig } from "@langchain/core/runnables";
import * as z from "zod";

/**
 * 1) State schema
 *
 * For now we keep it simple:
 * - top-level "input" fields mirror your UI props
 * - "normalized" fields are what later nodes will use
 */
export const IntakePlannerState = z.object({
    // ---- Raw UI-style inputs ----
    portfolioGoalInput: z.string().optional(),        // textarea goal text
    strategyTypeInput: z.string().optional(),         // e.g. "dividend_growth"
    riskLevelInput: z.string().optional(),            // e.g. "conservative" | "moderate" | "aggressive"
    timeHorizonInput: z.string().optional(),          // e.g. "10"

    startingCashInput: z.number().optional(),         // new capital to deploy
    monthlyDepositsInput: z.number().optional(),      // recurring contribution

    maxPositionPctInput: z.number().optional(),       // 0–100
    maxSectorPctInput: z.number().optional(),         // 0–100
    minCashReservedPctInput: z.number().optional(),   // 0–100
    allowFractionalInput: z.boolean().optional(),

    tickersToResearchInput: z.array(z.string()).optional(),
    notesInput: z.string().optional(),

    // Minimal version of your holdings (pulled from UIPortfolio)
    holdingsInput: z
        .array(
            z.object({
                symbol: z.string(),
                shares: z.number(),
                avgCost: z.number().optional(),
            })
        )
        .optional(),

    // ---- Normalized output that next nodes will read ----

    portfolio_goal: z
        .object({
            strategy_type: z.enum([
                "dividend_growth",
                "high_yield",
                "balanced",
                "total_return",
            ]),
            risk_tolerance: z.enum(["low", "moderate", "high"]),
            time_horizon_years: z.number().nullable(),
            notes: z.string(),
        })
        .optional(),

    constraints: z
        .object({
            max_position_pct: z.number(),       // 0–1
            max_sector_pct: z.number(),         // 0–1
            allow_fractional_shares: z.boolean(),
            min_cash_reserve_pct: z.number(),   // 0–1
        })
        .optional(),

    cash: z
        .object({
            starting_cash: z.number(),
            monthly_deposit: z.number(),
            available_to_invest: z.number(),
        })
        .optional(),

    universe: z
        .object({
            allowed_tickers: z.array(z.string()),
            excluded_tickers: z.array(z.string()),
        })
        .optional(),

    current_holdings: z
        .array(
            z.object({
                ticker: z.string(),
                shares: z.number(),
                cost_basis: z.number().nullable(),
                sector: z.string().optional(),
                current_price: z.number().optional(),
                current_value: z.number().optional(),
            })
        )
        .optional(),

    debug: z
        .object({
            trace: z.array(z.string()),
        })
        .optional(),
});

export type IntakePlannerStateType = z.infer<typeof IntakePlannerState>;
type PortfolioGoal = NonNullable<IntakePlannerStateType["portfolio_goal"]>;
type StrategyType = PortfolioGoal["strategy_type"];
type RiskTolerance = PortfolioGoal["risk_tolerance"];

/**
 * 2) Helpers to normalize strategy + risk
 */

function normalizeStrategyType(
    strategyTypeInput?: string
): StrategyType {
    const raw = (strategyTypeInput || "").toLowerCase();

    if (raw.includes("dividend")) return "dividend_growth";
    if (raw.includes("yield")) return "high_yield";
    if (raw.includes("total")) return "total_return";
    if (raw.includes("balance")) return "balanced";

    // Fallback – your UI defaults to dividend_growth anyway
    return "dividend_growth";
}

function normalizeRiskTolerance(
    riskLevelInput?: string
): RiskTolerance {
    const raw = (riskLevelInput || "").toLowerCase();

    if (raw.includes("conservative") || raw.includes("low")) return "low";
    if (raw.includes("aggressive") || raw.includes("high")) return "high";

    return "moderate";
}

function parseTimeHorizonYears(timeHorizonInput?: string): number | null {
    if (!timeHorizonInput) return null;

    // Inputs like "3", "5", "10", "20", "30"
    const n = Number.parseInt(timeHorizonInput, 10);
    if (Number.isNaN(n) || n <= 0) return null;

    // Treat "30" (or 30+) as 30-year horizon
    return n;
}

/**
 * 3) The intake_planner node
 *
 * Pure function: takes the current state, returns updates.
 */

export function intakePlannerNode(
    state: IntakePlannerStateType,
    _config?: RunnableConfig
): Partial<IntakePlannerStateType> {
    // ---- Inputs with defaults ----
    const portfolioGoalText = state.portfolioGoalInput ?? "";
    const strategyType = normalizeStrategyType(state.strategyTypeInput);
    const riskTolerance = normalizeRiskTolerance(state.riskLevelInput);
    const timeHorizonYears = parseTimeHorizonYears(state.timeHorizonInput);

    const startingCash = state.startingCashInput ?? 0;
    const monthlyDeposit = state.monthlyDepositsInput ?? 0;

    // Constraints from UI (fall back to sensible defaults)
    const maxPositionPctUi = state.maxPositionPctInput ?? 15; // %
    const maxSectorPctUi = state.maxSectorPctInput ?? 30;     // %
    const minCashPctUi = state.minCashReservedPctInput ?? 5;  // %

    const allowFractional =
        state.allowFractionalInput !== undefined
            ? state.allowFractionalInput
            : true;

    // ---- Compute available_to_invest (similar to your UI) ----
    const investableAmount = startingCash;
    const minCashReserved =
        (investableAmount * (minCashPctUi || 0)) / 100.0;
    const availableToInvest = Math.max(investableAmount - minCashReserved, 0);

    // ---- Build universe (existing holdings + tickersToResearch) ----
    const holdings = state.holdingsInput ?? [];
    const researchTickers = state.tickersToResearchInput ?? [];

    const holdingTickers = holdings.map((h) => h.symbol.toUpperCase());
    const researchUpper = researchTickers.map((t) => t.toUpperCase());

    const allowedSet = new Set<string>([...holdingTickers, ...researchUpper]);
    const allowed_tickers = Array.from(allowedSet);

    // we’ll later add explicit exclude logic (e.g. from notesInput)
    const excluded_tickers: string[] = [];

    // ---- Normalize holdings ----
    const current_holdings =
        holdings
            .filter((h) => h.symbol && h.shares > 0)
            .map((h) => ({
                ticker: h.symbol.toUpperCase(),
                shares: h.shares,
                cost_basis:
                    typeof h.avgCost === "number" && !Number.isNaN(h.avgCost)
                        ? h.avgCost
                        : null,
                sector: undefined,
                current_price: undefined,
                current_value: undefined,
            })) ?? [];

    // ---- Build portfolio_goal ----
    const portfolio_goal: NonNullable<
        IntakePlannerStateType["portfolio_goal"]
    > = {
        strategy_type: strategyType,
        risk_tolerance: riskTolerance,
        time_horizon_years: timeHorizonYears,
        notes:
            portfolioGoalText.trim() ||
            "No explicit goal provided; using defaults from UI selections.",
    };

    // ---- Build constraints (convert % -> fractions) ----
    const constraints: NonNullable<
        IntakePlannerStateType["constraints"]
    > = {
        max_position_pct: maxPositionPctUi / 100.0,
        max_sector_pct: maxSectorPctUi / 100.0,
        min_cash_reserve_pct: minCashPctUi / 100.0,
        allow_fractional_shares: allowFractional,
    };

    // ---- Build cash ----
    const cash: NonNullable<IntakePlannerStateType["cash"]> = {
        starting_cash: startingCash,
        monthly_deposit: monthlyDeposit,
        available_to_invest: availableToInvest,
    };

    // ---- Build universe ----
    const universe: NonNullable<
        IntakePlannerStateType["universe"]
    > = {
        allowed_tickers,
        excluded_tickers,
    };

    // ---- Debug trace ----
    const prevTrace = state.debug?.trace ?? [];
    const summaryLine = `intake_planner: strategy=${portfolio_goal.strategy_type}, risk=${portfolio_goal.risk_tolerance}, horizon=${portfolio_goal.time_horizon_years ?? "n/a"}y, available_to_invest=${cash.available_to_invest.toFixed(
        2
    )}, tickers=${universe.allowed_tickers.length}, holdings=${current_holdings.length}`;

    const debug: NonNullable<IntakePlannerStateType["debug"]> = {
        trace: [...prevTrace, summaryLine],
    };

    // Node returns only the updates
    return {
        portfolio_goal,
        constraints,
        cash,
        universe,
        current_holdings,
        debug,
    };
}

/**
 * 4) Build a tiny 1-node graph: START -> intake_planner -> END
 */

export const intakePlannerGraph = new StateGraph(IntakePlannerState)
    .addNode("intake_planner", intakePlannerNode)
    .addEdge(START, "intake_planner")
    .addEdge("intake_planner", END)
    .compile();
