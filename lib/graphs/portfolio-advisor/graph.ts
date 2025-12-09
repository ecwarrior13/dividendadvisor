// lib/graphs/portfolioAdvisor/graph.ts
import { StateGraph, START, END } from "@langchain/langgraph";
import { IntakePlannerState } from "./state";
import { intakePlannerNode } from "@/lib/graphs/portfolio-advisor/intake-planner-node";
import { goalInterpreterNode } from "@/lib/graphs/portfolio-advisor/goal-interpreter-node";
import { dataMetricsNode } from "@/lib/graphs/portfolio-advisor/data-metrics-node";
import { strategyDividendGrowthNode } from "./strategy-dividendgrowth-node";
import { riskManagerNode } from "./risk-manager-node";
import { allocatorNode } from "./allocator-node";

export const intakePlannerGraph = new StateGraph(IntakePlannerState)
    .addNode("intake_planner", intakePlannerNode)
    .addNode("goal_interpreter", goalInterpreterNode)
    .addNode("data_metrics", dataMetricsNode)
    .addNode("strategy_dividend_growth_node", strategyDividendGrowthNode)
    .addNode("risk_manager_node", riskManagerNode)
    .addNode("allocator_node", allocatorNode) // ✅ new

    .addEdge(START, "intake_planner")
    .addEdge("intake_planner", "goal_interpreter")
    .addEdge("goal_interpreter", "data_metrics")
    .addEdge("data_metrics", "strategy_dividend_growth_node")
    .addEdge("strategy_dividend_growth_node", "risk_manager_node")
    .addEdge("risk_manager_node", "allocator_node")
    .addEdge("allocator_node", END)
    .compile();