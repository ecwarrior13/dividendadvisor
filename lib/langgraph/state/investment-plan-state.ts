// lib/langgraph/state/investment-plan-state.ts
// State schema for the Investment Plan LangGraph
// Uses Annotation.Root for type-safe state management

import { Annotation } from "@langchain/langgraph";
import { BaseMessage } from "@langchain/core/messages";
import type {
    InvestmentPlanInput,
    PortfolioGoal,
    PortfolioConstraints,
    CashInfo,
    NormalizedHolding,
    TickerUniverse,
    DebugTrace,
    FundamentalsAnalysisOutput,
    RiskAnalysisOutput,
    AllocationRecommendation,
    InvestmentPlanOutput,
} from "../types";

// ==========================================
// State Annotation Definition
// ==========================================

export const InvestmentPlanStateAnnotation = Annotation.Root({
    // ==========================================
    // Input (Raw from UI)
    // ==========================================
    raw_input: Annotation<InvestmentPlanInput | null>({
        reducer: (_, next) => next,
        default: () => null,
    }),

    // ==========================================
    // Messages (for LLM conversation history)
    // ==========================================
    messages: Annotation<BaseMessage[]>({
        reducer: (current, next) => {
            if (Array.isArray(next)) {
                return [...current, ...next];
            }
            return [...current, next];
        },
        default: () => [],
    }),

    // ==========================================
    // Intake Planner Output (Normalized)
    // ==========================================
    portfolio_goal: Annotation<PortfolioGoal | null>({
        reducer: (_, next) => next,
        default: () => null,
    }),

    constraints: Annotation<PortfolioConstraints | null>({
        reducer: (_, next) => next,
        default: () => null,
    }),

    cash: Annotation<CashInfo | null>({
        reducer: (_, next) => next,
        default: () => null,
    }),

    current_holdings: Annotation<NormalizedHolding[]>({
        reducer: (_, next) => next,
        default: () => [],
    }),

    universe: Annotation<TickerUniverse | null>({
        reducer: (_, next) => next,
        default: () => null,
    }),

    // ==========================================
    // Fundamentals Analysis Output
    // ==========================================
    fundamentals_analysis: Annotation<FundamentalsAnalysisOutput[]>({
        reducer: (current, next) => {
            // Merge by ticker, replacing existing entries
            const map = new Map(current.map(item => [item.ticker, item]));
            next.forEach(item => map.set(item.ticker, item));
            return Array.from(map.values());
        },
        default: () => [],
    }),

    // ==========================================
    // Risk Analysis Output
    // ==========================================
    risk_analysis: Annotation<RiskAnalysisOutput | null>({
        reducer: (_, next) => next,
        default: () => null,
    }),

    // ==========================================
    // Allocation Recommendations
    // ==========================================
    recommendations: Annotation<AllocationRecommendation[]>({
        reducer: (_, next) => next,
        default: () => [],
    }),

    // ==========================================
    // Final Investment Plan
    // ==========================================
    investment_plan: Annotation<InvestmentPlanOutput | null>({
        reducer: (_, next) => next,
        default: () => null,
    }),

    // ==========================================
    // Debug & Tracing
    // ==========================================
    debug_trace: Annotation<DebugTrace[]>({
        reducer: (current, next) => [...current, ...next],
        default: () => [],
    }),

    // ==========================================
    // Workflow Status
    // ==========================================
    current_step: Annotation<string>({
        reducer: (_, next) => next,
        default: () => "intake",
    }),

    error: Annotation<string | null>({
        reducer: (_, next) => next,
        default: () => null,
    }),

    is_complete: Annotation<boolean>({
        reducer: (_, next) => next,
        default: () => false,
    }),
});

// ==========================================
// Type Exports
// ==========================================

export type InvestmentPlanState = typeof InvestmentPlanStateAnnotation.State;
export type InvestmentPlanUpdate = typeof InvestmentPlanStateAnnotation.Update;