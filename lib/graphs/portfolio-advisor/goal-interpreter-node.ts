// lib/graphs/portfolioAdvisor/goalInterpreter.node.ts
import type { RunnableConfig } from "@langchain/core/runnables";
import { ChatOpenAI } from "@langchain/openai";
import {
    IntakePlannerStateType,
    LlmGoalInferenceSchema,
    DebugSchema,
} from "./state";

// Configure LLM once for this node
const goalInterpreterModel = new ChatOpenAI({
    model: "gpt-5-nano",
}).withStructuredOutput(LlmGoalInferenceSchema);

/**
 * goal_interpreter node
 *
 * Uses an LLM to interpret the user's free-text goal and map it to:
 * - strategy_type
 * - risk_tolerance
 * - time_horizon_years
 * with a short reasoning string.
 */
export async function goalInterpreterNode(
    state: IntakePlannerStateType,
    _config?: RunnableConfig
): Promise<Partial<IntakePlannerStateType>> {
    const freeTextGoal = state.portfolioGoalInput ?? "";
    const uiStrategy = state.strategyTypeInput ?? "";
    const uiRisk = state.riskLevelInput ?? "";

    // If there's no free-text goal, skip LLM and just log that we skipped
    if (!freeTextGoal.trim()) {
        const prevTrace = state.debug?.trace ?? [];
        const debug = DebugSchema.parse({
            trace: [...prevTrace, "goal_interpreter: skipped (no free-text goal)"],
        });

        return { debug };
    }

    const prompt = [
        {
            role: "system" as const,
            content:
                "You are an assistant that interprets free-text investment goals and maps them to structured strategy settings.",
        },
        {
            role: "user" as const,
            content: `
User goal text:
${freeTextGoal}

UI hints:
- strategyTypeInput: ${uiStrategy || "n/a"}
- riskLevelInput: ${uiRisk || "n/a"}

Instructions:
1. Decide on a strategy_type from:
   - "dividend_growth"
   - "high_yield"
   - "balanced"
   - "total_return"
2. Decide on risk_tolerance from:
   - "low"
   - "moderate"
   - "high"
3. Infer a time_horizon_years (integer, e.g. 3, 5, 10, 20, 30) if possible; otherwise use null.
4. Explain your reasoning in 1–3 sentences.
`,
        },
    ];

    try {
        const parsed = await goalInterpreterModel.invoke(prompt);

        const prevTrace = state.debug?.trace ?? [];
        const debug = DebugSchema.parse({
            trace: [
                ...prevTrace,
                `goal_interpreter: inferred strategy=${parsed.strategy_type}, risk=${parsed.risk_tolerance}, horizon=${parsed.time_horizon_years ?? "n/a"}`,
            ],
        });

        return {
            llm_goal_inference: parsed,
            debug,
        };
    } catch (err) {
        const prevTrace = state.debug?.trace ?? [];
        const debug = DebugSchema.parse({
            trace: [
                ...prevTrace,
                `goal_interpreter: LLM error (${String(err)})`,
            ],
        });
        // On error, we just log and don't set llm_goal_inference
        return { debug };
    }
}
