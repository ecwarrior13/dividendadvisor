// app/api/advisor/route.ts
// API route to run the investment plan LangGraph

import { NextRequest, NextResponse } from "next/server";
import { runInvestmentPlan } from "@/lib/langgraph/graphs/investment-plan-graph";
import type { InvestmentPlanInput } from "@/lib/langgraph/types";
import type { InvestmentPlanState } from "@/lib/langgraph/state/investment-plan-state";

// ==========================================
// Serializable Types (for JSON response)
// ==========================================

export interface SerializableInvestmentPlanState {
    raw_input: InvestmentPlanState["raw_input"];
    portfolio_goal: InvestmentPlanState["portfolio_goal"];
    constraints: InvestmentPlanState["constraints"];
    cash: InvestmentPlanState["cash"];
    current_holdings: InvestmentPlanState["current_holdings"];
    universe: InvestmentPlanState["universe"];
    fundamentals_analysis: InvestmentPlanState["fundamentals_analysis"];
    risk_analysis: InvestmentPlanState["risk_analysis"];
    recommendations: InvestmentPlanState["recommendations"];
    investment_plan: InvestmentPlanState["investment_plan"];
    debug_trace: InvestmentPlanState["debug_trace"];
    current_step: InvestmentPlanState["current_step"];
    error: InvestmentPlanState["error"];
    is_complete: InvestmentPlanState["is_complete"];
}

export interface InvestmentPlanResponse {
    success: boolean;
    state: SerializableInvestmentPlanState;
    error?: string;
}

// ==========================================
// Serialization Helper
// ==========================================

function serializeState(state: InvestmentPlanState): SerializableInvestmentPlanState {
    return {
        raw_input: state.raw_input,
        portfolio_goal: state.portfolio_goal,
        constraints: state.constraints,
        cash: state.cash,
        current_holdings: state.current_holdings,
        universe: state.universe,
        fundamentals_analysis: state.fundamentals_analysis,
        risk_analysis: state.risk_analysis,
        recommendations: state.recommendations,
        investment_plan: state.investment_plan,
        debug_trace: state.debug_trace,
        current_step: state.current_step,
        error: state.error,
        is_complete: state.is_complete,
        // Omitting 'messages' - contains non-serializable LangChain objects
    };
}

// ==========================================
// POST Handler
// ==========================================

export async function POST(request: NextRequest) {
    try {
        // Parse request body
        const body = await request.json();
        const input = body as InvestmentPlanInput;

        // Validate required fields
        if (!input.portfolio_id || !input.current_holdings) {
            return NextResponse.json(
                {
                    success: false,
                    error: "Missing required fields: portfolio_id and current_holdings",
                    state: createErrorState(input, "Missing required fields"),
                } satisfies InvestmentPlanResponse,
                { status: 400 }
            );
        }

        // Run the LangGraph
        const result = await runInvestmentPlan(input);

        // Return serialized response
        return NextResponse.json({
            success: result.success,
            state: serializeState(result.state),
            error: result.error,
        } satisfies InvestmentPlanResponse);

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        console.error("Investment plan API error:", errorMessage);

        return NextResponse.json(
            {
                success: false,
                error: errorMessage,
                state: createErrorState(null, errorMessage),
            } satisfies InvestmentPlanResponse,
            { status: 500 }
        );
    }
}

// ==========================================
// Helper: Create Error State
// ==========================================

function createErrorState(
    input: InvestmentPlanInput | null,
    errorMessage: string
): SerializableInvestmentPlanState {
    return {
        raw_input: input,
        portfolio_goal: null,
        constraints: null,
        cash: null,
        current_holdings: [],
        universe: null,
        fundamentals_analysis: [],
        risk_analysis: null,
        recommendations: [],
        investment_plan: null,
        debug_trace: [
            {
                agent_id: "api_route",
                timestamp: new Date().toISOString(),
                message: `API error: ${errorMessage}`,
            },
        ],
        current_step: "error",
        error: errorMessage,
        is_complete: false,
    };
}

// ==========================================
// Config: Increase timeout for AI operations
// ==========================================

export const maxDuration = 60; // 60 seconds (Vercel Pro limit)