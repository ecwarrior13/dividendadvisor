import { NextRequest, NextResponse } from "next/server";
import { intakePlannerGraph } from "@/lib/graphs/portfolio-advisor/graph";
import { IntakePlannerState } from "@/lib/graphs/portfolio-advisor/state";
import type { z } from "zod";

export async function POST(req: NextRequest) {
    try {
        const body = await req.json();

        const {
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
            holdings,
            mode, // "test" | "live"
        } = body;

        // 🔢 Helper to safely coerce possible string/undefined to number with fallback
        const toNumber = (value: unknown, fallback: number): number => {
            if (value === null || value === undefined || value === "") {
                return fallback;
            }
            const n = Number(value);
            return Number.isFinite(n) ? n : fallback;
        };

        const startingCashNum = toNumber(startingCash, 0);
        const monthlyDepositsNum = toNumber(monthlyDeposits, 0);
        const maxPositionPctNum = toNumber(maxPositionPct, 15);
        const maxSectorPctNum = toNumber(maxSectorPct, 30);
        const minCashReservedPctNum = toNumber(minCashReservedPct, 5);

        const initialState: z.infer<typeof IntakePlannerState> = {
            // --- raw-ish inputs ---
            portfolioGoalInput: portfolioGoal ?? "",
            strategyTypeInput: strategyType ?? "",
            riskLevelInput: riskLevel ?? "",
            timeHorizonInput: timeHorizon ?? "",

            startingCashInput: startingCashNum,
            monthlyDepositsInput: monthlyDepositsNum,

            maxPositionPctInput: maxPositionPctNum,
            maxSectorPctInput: maxSectorPctNum,
            minCashReservedPctInput: minCashReservedPctNum,
            allowFractionalInput:
                typeof allowFractional === "boolean"
                    ? allowFractional
                    : true,

            tickersToResearchInput: Array.isArray(tickersToResearch)
                ? tickersToResearch
                : [],
            notesInput: notes ?? "",
            holdingsInput: Array.isArray(holdings) ? holdings : [],

            // --- normalized/derived state (initially empty) ---
            portfolio_goal: undefined,
            constraints: undefined,
            cash: undefined,
            universe: undefined,
            current_holdings: undefined,
            llm_goal_inference: undefined,
            metrics: undefined,
            strategy_dividend_growth: undefined,
            debug: { trace: [] },
        };

        // Pass mode down to graph so data_metrics can see it
        const result = await intakePlannerGraph.invoke(initialState, {
            configurable: {
                mode: mode === "live" ? "live" : "test",
            },
        });

        return NextResponse.json(
            {
                ok: true,
                portfolio_goal: result.portfolio_goal,
                constraints: result.constraints,
                cash: result.cash,
                universe: result.universe,
                current_holdings: result.current_holdings,
                llm_goal_inference: result.llm_goal_inference,
                metrics: result.metrics,
                strategy_dividend_growth: result.strategy_dividend_growth,
                risk_analysis: result.risk_analysis,
                allocation_plan: result.allocation_plan,
                debug: result.debug,
            },
            { status: 200 }
        );
    } catch (error) {
        console.error("Error in intake plan route:", error);
        return NextResponse.json(
            {
                ok: false,
                error:
                    error instanceof Error
                        ? error.message
                        : "Unknown error",
            },
            { status: 500 }
        );
    }
}
