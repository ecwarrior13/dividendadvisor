🚀 LangGraph Agent Template (v1.0)

Guide for Creating New Agent Nodes in the Portfolio Advisor Graph

This guide provides a clean, structured process for adding new agents (nodes) to your LangGraph-powered portfolio intelligence system.
Use it anytime you add a new capability, such as:

data_metrics

strategy_dividend_growth

strategy_value

risk_manager

allocator

explainer

…or any future node

1. 🔍 Before You Begin — Define the Agent

Every node must answer two questions:

1. What does this agent READ from the graph state?

e.g.:

tickers

holdings

portfolio_goal

constraints

metrics

2. What does this agent WRITE into the graph state?

e.g.:

portfolio_goal

metrics.by_ticker

strategy_analysis

risk_analysis

allocation

explanation

debug.trace

This determines what your state schema must include.

2. 🧱 File Structure Template

Every agent should live in its own 2–3 file cluster:

lib/
graphs/
portfolioAdvisor/
<agentName>.helpers.ts // Pure functions, transformations  
 <agentName>.node.ts // The node logic  
 state.ts // Shared graph state schema  
 graph.ts // Nodes + edges wiring

Examples:

dataMetrics.helpers.ts, dataMetrics.node.ts

strategyGrowth.helpers.ts, strategyGrowth.node.ts

3. 📐 Step 1 — Extend the State Schema

All state fields this agent uses must exist in state.ts.

Example: Adding metrics.by_ticker
export const MetricsSchema = z.object({
by_ticker: z.record(
z.string(),
z.object({
ticker: z.string(),
price: z.number().nullable(),
sector: z.string().nullable(),
dividend_yield: z.number().nullable(),
// ...
})
),
});

export type Metrics = z.infer<typeof MetricsSchema>;

// Add to master state:
export const PortfolioState = z.object({
// ...
metrics: MetricsSchema.optional(),
});

4. 🧪 Step 2 — Create <agentName>.helpers.ts

Helpers should be:

✔ Pure functions
✔ No state mutation
✔ No side effects
✔ Easy to write tests for

Template:
// lib/graphs/portfolioAdvisor/<agent>.helpers.ts

export function normalizeSomething(input: string) {
return input.trim().toUpperCase();
}

export function calculateSomething(a: number, b: number) {
return a + b;
}

5. 🤖 Step 3 — Create <agentName>.node.ts

This is your LangGraph node.
Nodes:

Receive the entire state

Return partial state (only the fields this node owns)

Boilerplate Template
// lib/graphs/portfolioAdvisor/<agentName>.node.ts

import type { RunnableConfig } from "@langchain/core/runnables";
import {
PortfolioStateType,
SomeSchema,
DebugSchema,
} from "./state";
import {
normalizeX,
helperY,
} from "./<agentName>.helpers";

export function <agentName>Node(
state: PortfolioStateType,
\_config?: RunnableConfig
): Partial<PortfolioStateType> {
// --- READ from state ---
const tickers = state.universe?.allowed_tickers ?? [];
const holdings = state.current_holdings ?? [];

// --- Node Logic ---
const calculations = tickers.map((t) => normalizeX(t));
const result = SomeSchema.parse({ ... });

// --- Debug Trace ---
const previous = state.debug?.trace ?? [];
const debug = DebugSchema.parse({
trace: [...previous, "<agentName>: completed"],
});

// --- WRITE ---
return {
some_state_field: result,
debug,
};
}

6. 🔗 Step 4 — Add Node to graph.ts
   // lib/graphs/portfolioAdvisor/graph.ts

import { StateGraph, START, END } from "@langchain/langgraph";
import { PortfolioState } from "./state";

// Nodes
import { intakePlannerNode } from "./intakePlanner.node";
import { dataMetricsNode } from "./dataMetrics.node"; // new node

export const portfolioGraph = new StateGraph(PortfolioState)
// Node registrations
.addNode("intake_planner", intakePlannerNode)
.addNode("data_metrics", dataMetricsNode)

// Edges
.addEdge(START, "intake_planner")
.addEdge("intake_planner", "data_metrics")
.addEdge("data_metrics", END)

.compile();

Each edge defines the execution order.

7. 🧩 Step 5 — Add Outputs to UI

Each agent produces a slice of state.

Example for data_metrics:

<AiPlanResults result={graphResult} />

and inside that component, show:

{result.metrics?.by_ticker && (
<TickerTable data={result.metrics.by_ticker} />
)}

This ensures you always “see inside the brain” of each node.

8. 🧠 Step 6 — Debugging Pattern

Every agent must append a debug line:

const debug = DebugSchema.parse({
trace: [...prev, "<agentName>: did something"],
});

This gives you:

intake_planner: strategy=dividend_growth, risk=moderate
data_metrics: fetched 12 tickers
strategy_growth: ranked 12 tickers
risk_manager: applied constraints
allocator: created 3 recommendations

Debug trace is your single most important tool for multi-agent clarity.

9. 📦 Final Agent Checklist

Before committing a new node:

✔ State schema updated
✔ Helpers file created
✔ Node implemented
✔ Node added to graph
✔ Debug trace appended
✔ UI updated to display its output
✔ API route updated if needed 10. 📘 Example Agent Blueprint

Use this as the start of any new agent:

// Example: newAgent.node.ts

export function newAgentNode(
state: PortfolioStateType
): Partial<PortfolioStateType> {

// 1. READ
const tickers = state.universe?.allowed_tickers ?? [];

// 2. PROCESS
const output = doWorkOn(tickers);

// 3. DEBUG
const debug = {
trace: [...(state.debug?.trace ?? []), "newAgent: processed tickers"],
};

// 4. RETURN PARTIAL STATE
return {
newField: output,
debug,
};
}

11. 🔥 What This Template Enables

With this structure:

You can add a new agent in under 20 minutes

Every node is isolated and testable

You avoid giant files

State is predictable and typed

The graph grows cleanly:
intake → metrics → strategy → risk → allocator → explainer

This is exactly how production-grade LangGraph architectures are built.

12. 🎁 Next Steps (Pick One)

I can now generate:

✅ A complete data_metrics agent
✅ A complete strategy_dividend_growth agent
✅ A complete risk_manager agent
✅ A documented “full pipeline graph”
✅ A starter test suite for each node
