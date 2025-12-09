// lib/graphs/portfolioAdvisor/riskManager.node.ts

import type { RunnableConfig } from "@langchain/core/runnables";
import {
    IntakePlannerStateType,
    DebugSchema,
} from "./state";
import { buildRiskAnalysis } from "./risk-manager-helpers";

export async function riskManagerNode(
    state: IntakePlannerStateType,
    _config?: RunnableConfig
): Promise<Partial<IntakePlannerStateType>> {
    const prevTrace = state.debug?.trace ?? [];

    const metrics = state.metrics?.by_ticker ?? null;
    const currentHoldings = state.current_holdings ?? [];
    const constraints = state.constraints ?? null;
    const strategyDG = state.strategy_dividend_growth ?? null;

    if (!metrics || Object.keys(metrics).length === 0) {
        const debug = DebugSchema.parse({
            trace: [
                ...prevTrace,
                "risk_manager: no metrics available, skipping",
            ],
        });
        return { debug };
    }

    // Use strategy ranking as our candidate list (or fall back to all metrics)
    const ranking =
        strategyDG?.ranking && strategyDG.ranking.length > 0
            ? strategyDG.ranking
            : Object.keys(metrics);

    const maxPositionPct =
        constraints?.max_position_pct ?? null;
    const maxSectorPct =
        constraints?.max_sector_pct ?? null;

    const risk_analysis = buildRiskAnalysis(
        currentHoldings,
        metrics,
        maxPositionPct,
        maxSectorPct,
        ranking
    );

    const debug = DebugSchema.parse({
        trace: [
            ...prevTrace,
            `risk_manager: evaluated risk for ${Object.keys(risk_analysis.per_ticker).length
            } tickers and ${Object.keys(risk_analysis.per_sector).length
            } sectors`,
        ],
    });

    return {
        risk_analysis,
        debug,
    };
}
