// app/api/portfolio-advisor/intake-plan/route.ts
/* working pre-changes
import { NextRequest, NextResponse } from "next/server";
import { intakePlannerGraph } from "@/lib/graphs/intake-planner-openai";
import { IntakePlannerState } from "@/lib/graphs/intake-planner-openai";
import z from "zod";
*/
import { intakePlannerGraph } from "@/lib/graphs/portfolio-advisor/graph";
import { IntakePlannerState } from "@/lib/graphs/portfolio-advisor/state";
import { NextRequest, NextResponse } from "next/server";

import type { z } from "zod";

/**
 * Expected request body shape (from your PortfolioAdvisor UI):
 *
 * {
 *   portfolioGoal: string;
 *   strategyType: string;
 *   riskLevel: string;
 *   timeHorizon: string;
 *   startingCash: string;          // from <Input>, so it's a string
 *   monthlyDeposits: string;       // string
 *   maxPositionPct: string;
 *   maxSectorPct: string;
 *   minCashReservedPct: string;
 *   allowFractional: boolean;
 *   notes: string;
 *   tickersToResearch: string[];
 *   holdings: {
 *     symbol: string;
 *     shares: number;
 *     avgCost: number;
 *   }[];
 * }
 */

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
            mode,
        } = body ?? {};

        // Convert string inputs -> numbers where needed
        const startingCashNum = Number.parseFloat(startingCash ?? "0") || 0;
        const monthlyDepositsNum =
            Number.parseFloat(monthlyDeposits ?? "0") || 0;

        const maxPositionPctNum =
            Number.parseFloat(maxPositionPct ?? "15") || 15;
        const maxSectorPctNum =
            Number.parseFloat(maxSectorPct ?? "30") || 30;
        const minCashReservedPctNum =
            Number.parseFloat(minCashReservedPct ?? "5") || 5;

        // Map UI data into our graph's state schema
        const initialState: z.infer<typeof IntakePlannerState> = {
            portfolioGoalInput: portfolioGoal,
            strategyTypeInput: strategyType,
            riskLevelInput: riskLevel,
            timeHorizonInput: timeHorizon,

            startingCashInput: startingCashNum,
            monthlyDepositsInput: monthlyDepositsNum,

            maxPositionPctInput: maxPositionPctNum,
            maxSectorPctInput: maxSectorPctNum,
            minCashReservedPctInput: minCashReservedPctNum,
            allowFractionalInput: !!allowFractional,

            tickersToResearchInput: Array.isArray(tickersToResearch)
                ? tickersToResearch
                : [],
            notesInput: notes,

            holdingsInput: Array.isArray(holdings) ? holdings : [],

            // normalized fields will be filled by the node
            portfolio_goal: undefined,
            constraints: undefined,
            cash: undefined,
            universe: undefined,
            current_holdings: undefined,
            debug: { trace: [] },
        };

        // Run the graph – only intake_planner node for now
        const result = await intakePlannerGraph.invoke(initialState);

        // You can choose to return the whole state or only the normalized bits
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
                debug: result.debug,
            },
            { status: 200 }
        );
    } catch (err: any) {
        console.error("Error in intake-plan route:", err);
        return NextResponse.json(
            {
                ok: false,
                error: err?.message ?? "Unknown error",
            },
            { status: 500 }
        );
    }
}
