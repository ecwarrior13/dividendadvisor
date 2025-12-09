// lib/graphs/portfolioAdvisor/strategyDividendGrowth.node.ts
import type { RunnableConfig } from "@langchain/core/runnables";
import {
    IntakePlannerStateType,
    DividendGrowthStrategySchema,
    DebugSchema,
} from "./state";
import { computeDividendGrowthScoreForTicker } from "@/lib/graphs/portfolio-advisor/strategy-dividendgrowth-helper";

export async function strategyDividendGrowthNode(
    state: IntakePlannerStateType,
    _config?: RunnableConfig
): Promise<Partial<IntakePlannerStateType>> {
    const portfolioGoal = state.portfolio_goal;
    const metrics = state.metrics;

    const prevTrace = state.debug?.trace ?? [];

    if (!metrics || !metrics.by_ticker) {
        const debug = DebugSchema.parse({
            trace: [
                ...prevTrace,
                "strategy_dividend_growth: no metrics available, skipping",
            ],
        });
        return { debug };
    }

    const riskTolerance =
        portfolioGoal?.risk_tolerance ?? "moderate";

    const scoresByTicker: Record<string, any> = {};

    for (const [ticker, m] of Object.entries(metrics.by_ticker)) {
        // If we ever want to skip non-dividend payers:
        // if (!m.dividend_yield || m.dividend_yield <= 0) continue;

        const score = computeDividendGrowthScoreForTicker(
            m,
            riskTolerance
        );
        scoresByTicker[ticker] = score;
    }

    const ranking = Object.values(scoresByTicker)
        .sort((a, b) => b.total_score - a.total_score)
        .map((s) => s.ticker);

    const strategy_dividend_growth =
        DividendGrowthStrategySchema.parse({
            scores_by_ticker: scoresByTicker,
            ranking,
        });

    const debug = DebugSchema.parse({
        trace: [
            ...prevTrace,
            `strategy_dividend_growth: scored ${ranking.length} tickers; top=${ranking[0] ?? "n/a"}`,
        ],
    });

    return {
        strategy_dividend_growth,
        debug,
    };
}
