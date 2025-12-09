// app/actions/investment-plan-action.ts
// Server action to run the investment plan LangGraph
"use server";

import { runInvestmentPlan, type InvestmentPlanResult } from "@/lib/langgraph/graphs/investment-plan-graph";
import type { InvestmentPlanInput } from "@/lib/langgraph/types";
import type { InvestmentPlanState } from "@/lib/langgraph/state/investment-plan-state";

// Serializable version of the state for client components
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
    // Omit messages - they contain non-serializable LangChain objects
}

export interface SerializableInvestmentPlanResult {
    success: boolean;
    state: SerializableInvestmentPlanState;
    error?: string;
}

// Convert LangGraph state to serializable plain objects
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
        // Deliberately omitting 'messages' as it contains non-serializable LangChain objects
    };
}

export async function generateInvestmentPlan(
    input: InvestmentPlanInput
): Promise<SerializableInvestmentPlanResult> {
    try {
        const result = await runInvestmentPlan(input);

        return {
            success: result.success,
            state: serializeState(result.state),
            error: result.error,
        };
    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        console.error("Server action error:", errorMessage);

        return {
            success: false,
            state: {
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
                debug_trace: [{
                    agent_id: "server_action",
                    timestamp: new Date().toISOString(),
                    message: `Server action failed: ${errorMessage}`,
                }],
                current_step: "error",
                error: errorMessage,
                is_complete: false,
            },
            error: errorMessage,
        };
    }
}