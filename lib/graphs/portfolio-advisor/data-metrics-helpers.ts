// lib/graphs/portfolioAdvisor/dataMetrics.helpers.ts

import type { CompanyOverview } from "@/lib/types/db-types";
import {
    formatStockDataForLLM,
    createStockDataSummary,
} from "@/lib/database/stock-data";
import {
    TickerMetrics,
    TickerMetricsSchema,
} from "./state";

/**
 * Compute a simple consensus rating string from the raw analyst counts.
 * Mirrors the logic in formatStockDataForLLM but gives us a numeric context
 * if we ever want it.
 */
function computeAnalystConsensus(data: CompanyOverview): {
    label: string;
} {
    const strongBuy = data.analyst_rating_strong_buy || 0;
    const buy = data.analyst_rating_buy || 0;
    const hold = data.analyst_rating_hold || 0;
    const sell = data.analyst_rating_sell || 0;
    const strongSell = data.analyst_rating_strong_sell || 0;

    const total =
        strongBuy + buy + hold + sell + strongSell;

    const avg =
        total > 0
            ? (strongBuy * 5 +
                buy * 4 +
                hold * 3 +
                sell * 2 +
                strongSell * 1) / total
            : 3;

    const label =
        avg >= 4.5
            ? "Strong Buy"
            : avg >= 3.5
                ? "Buy"
                : avg >= 2.5
                    ? "Hold"
                    : avg >= 1.5
                        ? "Sell"
                        : "Strong Sell";

    return { label };
}

/**
 * Compute a human-readable data age string like "5 hours ago" or "2 days ago"
 */
function computeDataAge(updatedAt?: string | null): string {
    const updated = updatedAt ? new Date(updatedAt) : new Date();
    const now = new Date();
    const diffMs = now.getTime() - updated.getTime();
    const hours = Math.floor(diffMs / (1000 * 60 * 60));

    if (hours < 1) return "Less than 1 hour ago";
    if (hours < 24) return `${hours} hours ago`;
    const days = Math.floor(hours / 24);
    return `${days} days ago`;
}

/**
 * Map CompanyOverview (DB row) -> TickerMetrics
 */
export function mapCompanyOverviewToMetrics(
    data: CompanyOverview
): TickerMetrics {
    const consensus = computeAnalystConsensus(data);

    // ✅ Compute payout ratio: dividend per share / EPS (if both exist and EPS > 0)
    let payoutRatio: number | null = null;
    if (
        data.dividend_per_share != null &&
        data.eps != null &&
        data.eps > 0
    ) {
        payoutRatio = data.dividend_per_share / data.eps;
    }

    const metrics: TickerMetrics = {
        ticker: data.symbol || "",
        name: data.name || "Unknown",
        sector: data.sector || null,
        industry: data.industry || null,

        market_cap: data.market_capitalization ?? null,
        pe_ratio: data.pe_ratio ?? null,
        peg_ratio: data.peg_ratio ?? null,
        price_to_book: data.price_to_book_ratio ?? null,
        price_to_sales_ttm: data.price_to_sales_ratio_ttm ?? null,

        eps: data.eps ?? null,
        profit_margin: data.profit_margin ?? null,
        return_on_equity: data.return_on_equity_ttm ?? null,
        return_on_assets: data.return_on_assets_ttm ?? null,

        revenue_growth_yoy: data.quarterly_revenue_growth_yoy ?? null,
        earnings_growth_yoy: data.quarterly_earnings_growth_yoy ?? null,

        dividend_yield: data.dividend_yield ?? null,
        dividend_per_share: data.dividend_per_share ?? null,

        // ✅ now present:
        payout_ratio: payoutRatio,

        analyst_consensus: consensus.label,
        analyst_target_price: data.analyst_target_price ?? null,

        beta: data.beta ?? null,
        week52_high: data.week_52_high ?? null,
        week52_low: data.week_52_low ?? null,

        data_age: computeDataAge(data.updated_at),
    };

    return TickerMetricsSchema.parse(metrics);
}

/**
 * Build a text summary per ticker using your existing helpers,
 * ideal for LLM prompts or a "detail" view.
 */
export function buildSummaryFromCompanyOverview(
    data: CompanyOverview
): string {
    const formatted = formatStockDataForLLM(data);
    return createStockDataSummary(formatted);
}
