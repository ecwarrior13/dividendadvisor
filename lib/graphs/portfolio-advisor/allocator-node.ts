// lib/graphs/portfolio-advisor/allocator.node.ts

import type { RunnableConfig } from "@langchain/core/runnables";
import {
    IntakePlannerStateType,
    AllocationPlanSchema,
    DebugSchema,
} from "./state";

/**
 * Allocator node:
 * Turns cash + scores + risk constraints into a concrete allocation_plan.
 *
 * Reads:
 *  - startingCashInput, minCashReservedPctInput
 *  - constraints (max_position_pct, max_sector_pct, min_cash_reserved_pct, allow_fractional)
 *  - strategy_dividend_growth (scores_by_ticker, ranking)
 *  - metrics.by_ticker
 *  - risk_analysis (per_ticker, allowed_candidate_tickers)
 *
 * Writes:
 *  - allocation_plan
 *  - debug trace line
 */
export async function allocatorNode(
    state: IntakePlannerStateType,
    _config?: RunnableConfig
): Promise<Partial<IntakePlannerStateType>> {
    const prevTrace = state.debug?.trace ?? [];

    const strategyDG = state.strategy_dividend_growth ?? null;
    const metrics = state.metrics?.by_ticker ?? null;
    const risk = state.risk_analysis ?? null;
    const constraints = state.constraints ?? null;

    // If key prerequisites are missing, skip allocator
    if (!strategyDG || !metrics || !risk) {
        const debug = DebugSchema.parse({
            trace: [
                ...prevTrace,
                "allocator: missing strategy_dividend_growth, metrics, or risk_analysis – skipping allocation",
            ],
        });

        return {
            allocation_plan: undefined,
            debug,
        };
    }

    // --- 1) Determine investable cash for this cycle ---

    // Prefer a normalized cash slice if you added one; otherwise fall back to inputs
    const startingCashRaw =
        (state as any).cash?.starting_amount ??
        state.startingCashInput ??
        0;

    // Use normalized constraints if present; fallback to raw inputs
    const minCashReservedPct =
        constraints?.min_cash_reserve_pct ??
        state.minCashReservedPctInput ??
        0;

    const startingCash =
        typeof startingCashRaw === "number"
            ? startingCashRaw
            : Number(startingCashRaw) || 0;

    const reserved_cash =
        startingCash * (minCashReservedPct / 100);
    const cash_available_to_invest = Math.max(
        0,
        startingCash - reserved_cash
    );

    // If nothing to invest, just log and bail with a trivial plan
    if (cash_available_to_invest <= 0) {
        const debug = DebugSchema.parse({
            trace: [
                ...prevTrace,
                `allocator: no investable cash (starting=${startingCash.toFixed(
                    2
                )}, reserved=${reserved_cash.toFixed(
                    2
                )}) – skipping allocations`,
            ],
        });

        const emptyPlan = AllocationPlanSchema.parse({
            total_investable_cash: startingCash,
            reserved_cash,
            cash_available_to_invest,
            cash_allocated: 0,
            cash_leftover: 0,
            per_ticker: {},
            ordered_tickers: [],
            candidates_considered: 0,
        });

        return {
            allocation_plan: emptyPlan,
            debug,
        };
    }

    // --- 2) Candidate tickers: ranking ∩ allowed_candidate_tickers ---

    const ranking = strategyDG.ranking ?? [];
    const allowedSet = new Set(
        risk.allowed_candidate_tickers &&
            risk.allowed_candidate_tickers.length > 0
            ? risk.allowed_candidate_tickers
            : ranking
    );

    const candidateTickers = ranking
        .filter((t) => allowedSet.has(t))
        // Cap how many we consider this cycle (tunable)
        .slice(0, 10);

    if (candidateTickers.length === 0) {
        const debug = DebugSchema.parse({
            trace: [
                ...prevTrace,
                "allocator: no candidate tickers available after risk filtering – allocation plan is empty",
            ],
        });

        const emptyPlan = AllocationPlanSchema.parse({
            total_investable_cash: startingCash,
            reserved_cash,
            cash_available_to_invest,
            cash_allocated: 0,
            cash_leftover: cash_available_to_invest,
            per_ticker: {},
            ordered_tickers: [],
            candidates_considered: 0,
        });

        return {
            allocation_plan: emptyPlan,
            debug,
        };
    }

    // --- 3) Convert total_score → weights for this cycle ---

    const scores = candidateTickers.map((ticker) => {
        const s = strategyDG.scores_by_ticker[ticker];
        return s?.total_score ?? 0;
    });

    const sumScores =
        scores.reduce((acc, n) => acc + n, 0) || 1;

    const targetCycleWeights: Record<string, number> = {};
    candidateTickers.forEach((ticker, idx) => {
        const score = scores[idx];
        targetCycleWeights[ticker] = score / sumScores; // 0–1
    });

    // --- 4) Build per-ticker allocation plan ---

    const per_ticker: Record<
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
    > = {};

    let cash_allocated = 0;
    const minTicketDollars = 50; // you can tune or make configurable

    for (const ticker of candidateTickers) {
        const metricsForTicker = metrics[ticker];
        const riskTicker = risk.per_ticker[ticker];

        const w = targetCycleWeights[ticker] ?? 0;
        let planned = cash_available_to_invest * w;

        let reason = `Allocate ${(w * 100).toFixed(
            1
        )}% of this cycle's investable cash based on dividend growth score.`;
        let used_in_plan = true;

        // Skip if ticker is already at or above max position
        if (riskTicker?.over_max) {
            planned = 0;
            used_in_plan = false;
            reason = `Skip this cycle: ${ticker} is already at or above max position (${riskTicker.current_weight_pct?.toFixed(
                1
            )}% vs ${riskTicker.max_weight_pct?.toFixed(
                1
            )}%).`;
        }

        // Drop very tiny planned allocations (below $50)
        if (planned > 0 && planned < minTicketDollars) {
            reason = `Skip this cycle: planned allocation ($${planned.toFixed(
                2
            )}) is below minimum ticket size ($${minTicketDollars}).`;
            planned = 0;
            used_in_plan = false;
        }

        per_ticker[ticker] = {
            ticker,
            name: metricsForTicker?.name ?? ticker,
            planned_investment_dollars: planned,
            current_weight_pct:
                riskTicker?.current_weight_pct ?? null,
            est_final_weight_pct: null, // could estimate later if you know portfolio size
            target_cycle_weight_pct: w * 100,
            used_in_plan,
            reason,
        };

        cash_allocated += planned;
    }

    const cash_leftover = Math.max(
        0,
        cash_available_to_invest - cash_allocated
    );

    const allocation_plan = AllocationPlanSchema.parse({
        total_investable_cash: startingCash,
        reserved_cash,
        cash_available_to_invest,
        cash_allocated,
        cash_leftover,
        per_ticker,
        ordered_tickers: candidateTickers,
        candidates_considered: candidateTickers.length,
    });

    const debug = DebugSchema.parse({
        trace: [
            ...prevTrace,
            `allocator: built allocation plan for ${candidateTickers.length} candidates; ` +
            `allocating $${cash_allocated.toFixed(
                2
            )} and leaving $${cash_leftover.toFixed(2)} unallocated.`,
        ],
    });

    return {
        allocation_plan,
        debug,
    };
}
