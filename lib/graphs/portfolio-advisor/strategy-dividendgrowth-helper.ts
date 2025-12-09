// lib/graphs/portfolioAdvisor/strategyDividendGrowth.helpers.ts
import {
    DividendGrowthScore,
    DividendGrowthScoreSchema,
    TickerMetrics,
} from "./state";
import type { RiskTolerance } from "./state";

// Small helper to clamp into [0, 100]
const clamp01to100 = (value: number) =>
    Math.max(0, Math.min(100, value));

/**
 * Score yield for dividend growth.
 * Ideal-ish range: ~2%–6%
 */
function scoreYield(dividend_yield: number | null | undefined): number {
    if (dividend_yield == null || dividend_yield <= 0) return 0;

    const y = dividend_yield * 100; // % form

    if (y < 1) return 10; // too low to matter
    if (y >= 1 && y < 2) return 40;
    if (y >= 2 && y < 4) return 80; // sweet spot
    if (y >= 4 && y <= 6) return 90; // very attractive band
    if (y > 6 && y <= 9) return 65; // getting into riskier high yield
    return 40; // above 9% often risky / unsustainable
}

/**
 * Score payout ratio: want something like 30–70% for div growth.
 */
function scorePayoutRatio(
    payout_ratio: number | null | undefined
): { score: number; flag?: string } {
    if (payout_ratio == null || payout_ratio <= 0) {
        return { score: 30, flag: "no_payout_ratio_data" };
    }

    const p = payout_ratio; // assume 0–1

    if (p < 0.2) {
        return {
            score: 60,
            flag: "very_low_payout_may_prioritize_growth",
        };
    }
    if (p >= 0.2 && p <= 0.7) {
        return { score: 90 };
    }
    if (p > 0.7 && p <= 1.0) {
        return {
            score: 50,
            flag: "high_payout_less_room_for_growth",
        };
    }
    // p > 1.0
    return {
        score: 20,
        flag: "payout_above_100_unsustainable",
    };
}

/**
 * Score growth – blend revenue & earnings YoY growth.
 */
function scoreGrowth(
    revenue_growth_yoy: number | null | undefined,
    earnings_growth_yoy: number | null | undefined
): number {
    const rev = revenue_growth_yoy ?? 0;
    const eps = earnings_growth_yoy ?? 0;

    // Convert to % and then to buckets
    const revPct = rev * 100;
    const epsPct = eps * 100;

    // crude scoring
    const subScore = (g: number) => {
        if (g <= 0) return 20;
        if (g > 0 && g <= 5) return 50;
        if (g > 5 && g <= 10) return 70;
        if (g > 10 && g <= 20) return 85;
        if (g > 20) return 95;
        return 40;
    };

    const revScore = subScore(revPct);
    const epsScore = subScore(epsPct);

    // average
    return (revScore + epsScore) / 2;
}

/**
 * Score valuation with a very rough PE scoring.
 * For dividend growth we often prefer reasonable valuations.
 */
function scoreValuation(pe_ratio: number | null | undefined): number {
    if (pe_ratio == null || pe_ratio <= 0) return 50;

    const pe = pe_ratio;

    if (pe < 8) return 60; // cheap but maybe risk
    if (pe >= 8 && pe <= 22) return 85; // nice band
    if (pe > 22 && pe <= 35) return 65;
    if (pe > 35 && pe <= 60) return 45;
    return 30; // ultra-high PE
}

/**
 * Aggregate a dividend growth score for a single ticker.
 * Adjust slightly for risk tolerance (e.g., high risk can tolerate higher payout / higher yield).
 */
export function computeDividendGrowthScoreForTicker(
    metrics: TickerMetrics,
    riskTolerance: RiskTolerance
): DividendGrowthScore {
    const flags: string[] = [];

    const yield_score = scoreYield(metrics.dividend_yield);
    const payoutInfo = scorePayoutRatio(metrics.payout_ratio ?? null);
    const payoutScore = payoutInfo.score;
    if (payoutInfo.flag) flags.push(payoutInfo.flag);

    const growth_score = scoreGrowth(
        metrics.revenue_growth_yoy,
        metrics.earnings_growth_yoy
    );

    const valuation_score = scoreValuation(metrics.pe_ratio);

    // Safety ~ mostly payout + some valuation
    let safety_score = (payoutScore * 0.7 + valuation_score * 0.3);

    // Adjust for risk tolerance
    if (riskTolerance === "high") {
        // more tolerant of high payout / rich valuation
        safety_score *= 0.95;
    } else if (riskTolerance === "low") {
        // more penalty for risk
        safety_score *= 1.05;
    }

    safety_score = clamp01to100(safety_score);

    // Weighting scheme for total_score
    // You can change these later very easily.
    const total =
        yield_score * 0.35 +
        growth_score * 0.30 +
        safety_score * 0.20 +
        valuation_score * 0.15;

    const total_score = clamp01to100(total);

    const notes = `DG profile: yield=${(
        (metrics.dividend_yield ?? 0) * 100
    ).toFixed(2)}%, payout=${metrics.payout_ratio != null
            ? (metrics.payout_ratio * 100).toFixed(1) + "%"
            : "n/a"
        }, growth_rev=${metrics.revenue_growth_yoy != null
            ? (metrics.revenue_growth_yoy * 100).toFixed(1) + "%"
            : "n/a"
        }, growth_eps=${metrics.earnings_growth_yoy != null
            ? (metrics.earnings_growth_yoy * 100).toFixed(1) + "%"
            : "n/a"
        }, pe=${metrics.pe_ratio != null ? metrics.pe_ratio.toFixed(1) : "n/a"
        }`;

    const result: DividendGrowthScore = {
        ticker: metrics.ticker,
        name: metrics.name,
        total_score,
        yield_score,
        growth_score,
        safety_score,
        valuation_score,
        dividend_yield: metrics.dividend_yield,
        dividend_per_share: metrics.dividend_per_share,
        payout_ratio: metrics.payout_ratio ?? null,
        revenue_growth_yoy: metrics.revenue_growth_yoy,
        earnings_growth_yoy: metrics.earnings_growth_yoy,
        pe_ratio: metrics.pe_ratio,
        flags: flags.length ? flags : undefined,
        notes,
    };

    return DividendGrowthScoreSchema.parse(result);
}
