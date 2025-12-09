// lib/graphs/portfolio-advisor/riskManager.helpers.ts

import {
    RiskAnalysis,
    RiskAnalysisSchema,
    TickerMetrics,
    RiskPerTicker,
    RiskPerSector,
} from "./state";

/**
 * Try to derive current portfolio weight for each holding.
 * We support a few shapes of holdings:
 * - holding.weight_pct
 * - holding.market_value
 * - holding.shares * metrics.price (if you add price later)
 * For now we prioritize holding.weight_pct if present.
 */
export function computeWeightsFromHoldings(
    holdings: any[],
    metricsByTicker: Record<string, TickerMetrics>
): Record<string, number> {
    const weights: Record<string, number> = {};

    // First see if weight_pct is available on holdings
    let hasExplicitWeights = false;
    for (const h of holdings ?? []) {
        if (
            h &&
            typeof h.ticker === "string" &&
            typeof h.weight_pct === "number"
        ) {
            hasExplicitWeights = true;
            break;
        }
    }

    if (hasExplicitWeights) {
        for (const h of holdings ?? []) {
            if (
                h &&
                typeof h.ticker === "string" &&
                typeof h.weight_pct === "number"
            ) {
                weights[h.ticker.toUpperCase()] = h.weight_pct;
            }
        }
        return weights;
    }

    // Fallback: equal weights if we have no better info
    const tickers = (holdings ?? [])
        .map((h: any) => h?.ticker?.toUpperCase?.())
        .filter(Boolean);

    if (tickers.length === 0) return {};

    const equalWeight = 100 / tickers.length;
    for (const t of tickers) {
        weights[t] = equalWeight;
    }
    return weights;
}

/**
 * Aggregate ticker weights into sector weights using metrics.sector
 */
export function computeSectorWeights(
    weightsByTicker: Record<string, number>,
    metricsByTicker: Record<string, TickerMetrics>
): Record<string, number> {
    const sectorWeights: Record<string, number> = {};

    for (const [ticker, w] of Object.entries(weightsByTicker)) {
        const metrics = metricsByTicker[ticker];
        const sector =
            metrics?.sector ?? "Unknown / Unclassified";

        sectorWeights[sector] = (sectorWeights[sector] ?? 0) + w;
    }

    return sectorWeights;
}

/**
 * Build the full RiskAnalysis given inputs.
 */
export function buildRiskAnalysis(
    currentHoldings: any[],
    metricsByTicker: Record<string, TickerMetrics>,
    maxPositionPct: number | null,
    maxSectorPct: number | null,
    candidateRanking: string[]
): RiskAnalysis {
    const weightsByTicker = computeWeightsFromHoldings(
        currentHoldings,
        metricsByTicker
    );
    const sectorWeights = computeSectorWeights(
        weightsByTicker,
        metricsByTicker
    );

    const perTicker: Record<string, RiskPerTicker> = {};
    const perSector: Record<string, RiskPerSector> = {};
    const suggestions: string[] = [];

    // 1) Evaluate per-ticker risk vs maxPositionPct
    for (const [ticker, metrics] of Object.entries(
        metricsByTicker
    )) {
        const currentWeight = weightsByTicker[ticker] ?? null;
        const cap = maxPositionPct ?? null;

        let overMax = false;
        let headroom: number | null = null;
        let restrict_additional_buys = false;

        if (cap != null && currentWeight != null) {
            overMax = currentWeight > cap;
            headroom = cap - currentWeight;
            if (currentWeight >= cap) {
                restrict_additional_buys = true;
                suggestions.push(
                    `Reduce or avoid adding more ${ticker}: currently at ${currentWeight.toFixed(
                        1
                    )}% vs max ${cap.toFixed(1)}%.`
                );
            }
        }

        perTicker[ticker] = {
            ticker,
            name: metrics.name,
            sector: metrics.sector ?? null,
            current_weight_pct: currentWeight,
            max_weight_pct: cap,
            over_max: overMax,
            headroom_pct: headroom,
            restrict_additional_buys,
        };
    }

    // 2) Evaluate per-sector concentration vs maxSectorPct
    for (const [sector, weight] of Object.entries(
        sectorWeights
    )) {
        const cap = maxSectorPct ?? null;
        let overMax = false;
        let headroom: number | null = null;

        if (cap != null) {
            overMax = weight > cap;
            headroom = cap - weight;
            if (weight > cap) {
                suggestions.push(
                    `Sector ${sector} is at ${weight.toFixed(
                        1
                    )}% vs max ${cap.toFixed(
                        1
                    )}%. Consider steering new purchases to other sectors.`
                );
            }
        }

        perSector[sector] = {
            sector,
            current_weight_pct: weight,
            max_weight_pct: cap,
            over_max: overMax,
            headroom_pct: headroom,
        };
    }

    // 3) Filter candidate ranking to only "allowed" tickers for new buys
    const allowed_candidate_tickers: string[] = [];
    for (const t of candidateRanking) {
        const ticker = t.toUpperCase();
        const tickerRisk = perTicker[ticker];
        const sector =
            metricsByTicker[ticker]?.sector ?? "Unknown / Unclassified";
        const sectorRisk = perSector[sector];

        const tickerIsOver =
            tickerRisk?.max_weight_pct != null &&
            tickerRisk.current_weight_pct != null &&
            tickerRisk.current_weight_pct >=
            tickerRisk.max_weight_pct;

        const sectorIsOver =
            sectorRisk?.max_weight_pct != null &&
            sectorRisk.current_weight_pct != null &&
            sectorRisk.current_weight_pct >=
            sectorRisk.max_weight_pct;

        if (tickerIsOver || sectorIsOver) {
            // skip as candidate for *adding* more
            continue;
        }

        allowed_candidate_tickers.push(ticker);
    }

    // Optional high-level suggestions:
    if (allowed_candidate_tickers.length === 0) {
        suggestions.push(
            "All top-ranked candidates are constrained by current concentration limits. Consider adding cash or relaxing constraints."
        );
    } else {
        suggestions.push(
            `From a concentration perspective, top allowed candidates for new buys include: ${allowed_candidate_tickers
                .slice(0, 5)
                .join(", ")}.`
        );
    }

    const risk: RiskAnalysis = {
        per_ticker: perTicker,
        per_sector: perSector,
        allowed_candidate_tickers,
        suggestions,
        max_position_pct_used: maxPositionPct,
        max_sector_pct_used: maxSectorPct,
    };

    return RiskAnalysisSchema.parse(risk);
}
