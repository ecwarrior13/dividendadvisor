// lib/langgraph/graphs/investment-plan-graph.ts
// Main LangGraph orchestrator for the Investment Plan workflow
// Modular design - can add more agents as the system grows

import { StateGraph, START, END } from "@langchain/langgraph";
import {
    InvestmentPlanStateAnnotation,
    type InvestmentPlanState
} from "../state/investment-plan-state";
import { intakePlannerNode } from "@/lib/langgraph/agents/intake-planner";
import type { InvestmentPlanInput } from "../types";

// ==========================================
// Graph Definition
// ==========================================

function createInvestmentPlanGraph() {
    const graph = new StateGraph(InvestmentPlanStateAnnotation)
        // ==========================================
        // Add Nodes (Agents)
        // ==========================================
        .addNode("intake_planner", intakePlannerNode)

        // Future nodes (placeholder comments for now):
        // .addNode("fundamentals_analyzer", fundamentalsAnalyzerNode)
        // .addNode("risk_analyzer", riskAnalyzerNode)
        // .addNode("allocation_optimizer", allocationOptimizerNode)
        // .addNode("plan_synthesizer", planSynthesizerNode)

        // ==========================================
        // Add Edges
        // ==========================================

        // Start -> Intake Planner
        .addEdge(START, "intake_planner")

        // For now, go directly to END after intake
        // Later we'll add conditional routing to other agents
        .addEdge("intake_planner", END);

    // Future edges (when more agents are added):
    // .addConditionalEdges("intake_planner", routeAfterIntake)
    // .addEdge("fundamentals_analyzer", "risk_analyzer")
    // .addEdge("risk_analyzer", "allocation_optimizer")
    // .addEdge("allocation_optimizer", "plan_synthesizer")
    // .addEdge("plan_synthesizer", END)

    return graph;
}

// ==========================================
// Compile Graph
// ==========================================

let compiledGraph: ReturnType<typeof createInvestmentPlanGraph>["compile"] extends () => infer R ? R : never;

export function getInvestmentPlanGraph() {
    if (!compiledGraph) {
        compiledGraph = createInvestmentPlanGraph().compile();
    }
    return compiledGraph;
}

// ==========================================
// Helper: Run Investment Plan
// ==========================================

export interface InvestmentPlanResult {
    success: boolean;
    state: InvestmentPlanState;
    error?: string;
}

export async function runInvestmentPlan(
    input: InvestmentPlanInput
): Promise<InvestmentPlanResult> {
    try {
        const graph = getInvestmentPlanGraph();

        // Initialize state with raw input
        const initialState = {
            raw_input: input,
        };

        // Run the graph
        const finalState = await graph.invoke(initialState);

        return {
            success: !finalState.error,
            state: finalState as InvestmentPlanState,
            error: finalState.error || undefined,
        };

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        console.error("Investment plan graph error:", errorMessage);

        return {
            success: false,
            state: {
                raw_input: input,
                messages: [],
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
                    agent_id: "graph",
                    timestamp: new Date().toISOString(),
                    message: `Graph execution failed: ${errorMessage}`,
                }],
                current_step: "error",
                error: errorMessage,
                is_complete: false,
            },
            error: errorMessage,
        };
    }
}

// ==========================================
// Helper: Stream Investment Plan (for UI updates)
// ==========================================

export async function* streamInvestmentPlan(
    input: InvestmentPlanInput
): AsyncGenerator<{
    step: string;
    state: Partial<InvestmentPlanState>;
}> {
    try {
        const graph = getInvestmentPlanGraph();

        const initialState = {
            raw_input: input,
        };

        // Stream events from the graph
        for await (const event of await graph.stream(initialState)) {
            // Each event is keyed by node name
            for (const [nodeName, nodeState] of Object.entries(event)) {
                yield {
                    step: nodeName,
                    state: nodeState as Partial<InvestmentPlanState>,
                };
            }
        }

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        yield {
            step: "error",
            state: {
                error: errorMessage,
                debug_trace: [{
                    agent_id: "graph",
                    timestamp: new Date().toISOString(),
                    message: `Streaming failed: ${errorMessage}`,
                }],
            },
        };
    }
}

// ==========================================
// Export Graph Configuration
// ==========================================

export const investmentPlanGraphConfig = {
    name: "investment_plan",
    description: "Multi-agent workflow for generating investment plans",
    nodes: [
        { id: "intake_planner", name: "Intake Planner" },
        // Future nodes:
        // { id: "fundamentals_analyzer", name: "Fundamentals Analyzer" },
        // { id: "risk_analyzer", name: "Risk Analyzer" },
        // { id: "allocation_optimizer", name: "Allocation Optimizer" },
        // { id: "plan_synthesizer", name: "Plan Synthesizer" },
    ],
};