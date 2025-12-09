// lib/graphs/portfolioAdvisor/intakePlanner.node.ts
import type { RunnableConfig } from "@langchain/core/runnables";
import {
    IntakePlannerStateType,
    PortfolioGoalSchema,
    ConstraintsSchema,
    CashSchema,
    UniverseSchema,
    CurrentHoldingSchema,
    DebugSchema,
} from "./state";
import {
    normalizeStrategyType,
    normalizeRiskTolerance,
    parseTimeHorizonYears,
} from "@/lib/graphs/portfolio-advisor/intakePlanner-helpers";

/**
 * intake_planner node
 *
 * Takes UI-like inputs in state and returns a partial state update
 * with normalized:
 * - portfolio_goal
 * - constraints
 * - cash
 * - universe
 * - current_holdings
 * - debug.trace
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

    const maxPositionPctUi = state.maxPositionPctInput ?? 15; // %
    const maxSectorPctUi = state.maxSectorPctInput ?? 30;     // %
    const minCashPctUi = state.minCashReservedPctInput ?? 5;  // %

    const allowFractional =
        state.allowFractionalInput !== undefined
            ? state.allowFractionalInput
            : true;

    // ---- Cash & available_to_invest ----
    const investableAmount = startingCash;
    const minCashReserved = (investableAmount * (minCashPctUi || 0)) / 100.0;
    const availableToInvest = Math.max(investableAmount - minCashReserved, 0);

    // ---- Universe: holdings + research tickers ----
    const holdings = state.holdingsInput ?? [];
    const researchTickers = state.tickersToResearchInput ?? [];

    const holdingTickers = holdings.map((h) => h.symbol.toUpperCase());
    const researchUpper = researchTickers.map((t) => t.toUpperCase());

    const allowedSet = new Set<string>([...holdingTickers, ...researchUpper]);
    const allowed_tickers = Array.from(allowedSet);
    const excluded_tickers: string[] = []; // future: parse from notesInput

    // ---- Normalize holdings ----
    const current_holdings = holdings
        .filter((h) => h.symbol && h.shares > 0)
        .map((h) =>
            CurrentHoldingSchema.parse({
                ticker: h.symbol.toUpperCase(),
                shares: h.shares,
                cost_basis:
                    typeof h.avgCost === "number" && !Number.isNaN(h.avgCost)
                        ? h.avgCost
                        : null,
                sector: undefined,
                current_price: undefined,
                current_value: undefined,
            })
        );

    // ---- Build portfolio_goal ----
    const portfolio_goal = PortfolioGoalSchema.parse({
        strategy_type: strategyType,
        risk_tolerance: riskTolerance,
        time_horizon_years: timeHorizonYears,
        notes:
            portfolioGoalText.trim() ||
            "No explicit goal provided; using defaults from UI selections.",
    });

    // ---- Build constraints (convert % -> fractions) ----
    const constraints = ConstraintsSchema.parse({
        max_position_pct: maxPositionPctUi / 100.0,
        max_sector_pct: maxSectorPctUi / 100.0,
        min_cash_reserve_pct: minCashPctUi / 100.0,
        allow_fractional_shares: allowFractional,
    });

    // ---- Build cash ----
    const cash = CashSchema.parse({
        starting_cash: startingCash,
        monthly_deposit: monthlyDeposit,
        available_to_invest: availableToInvest,
    });

    // ---- Build universe ----
    const universe = UniverseSchema.parse({
        allowed_tickers,
        excluded_tickers,
    });

    // ---- Debug trace ----
    const prevTrace = state.debug?.trace ?? [];
    const summaryLine = `intake_planner: strategy=${portfolio_goal.strategy_type}, risk=${portfolio_goal.risk_tolerance}, horizon=${portfolio_goal.time_horizon_years ?? "n/a"}y, available_to_invest=${cash.available_to_invest.toFixed(
        2
    )}, tickers=${universe.allowed_tickers.length}, holdings=${current_holdings.length
        }`;

    const debug = DebugSchema.parse({
        trace: [...prevTrace, summaryLine],
    });

    return {
        portfolio_goal,
        constraints,
        cash,
        universe,
        current_holdings,
        debug,
    };
}
