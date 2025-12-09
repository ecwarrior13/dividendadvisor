// lib/graphs/portfolioAdvisor/intakePlanner.helpers.ts
import type { StrategyType, RiskTolerance } from "./state";

export function normalizeStrategyType(
    strategyTypeInput?: string
): StrategyType {
    const raw = (strategyTypeInput || "").toLowerCase();

    if (raw.includes("dividend")) return "dividend_growth";
    if (raw.includes("yield")) return "high_yield";
    if (raw.includes("total")) return "total_return";
    if (raw.includes("balance")) return "balanced";

    // Fallback
    return "dividend_growth";
}

export function normalizeRiskTolerance(
    riskLevelInput?: string
): RiskTolerance {
    const raw = (riskLevelInput || "").toLowerCase();

    if (raw.includes("conservative") || raw.includes("low")) return "low";
    if (raw.includes("aggressive") || raw.includes("high")) return "high";

    return "moderate";
}

export function parseTimeHorizonYears(
    timeHorizonInput?: string
): number | null {
    if (!timeHorizonInput) return null;

    const n = Number.parseInt(timeHorizonInput, 10);
    if (Number.isNaN(n) || n <= 0) return null;

    return n;
}
