// lib/graphs/portfolioAdvisor/dataMetrics.node.ts

import type { RunnableConfig } from "@langchain/core/runnables";
import {
    IntakePlannerStateType,
    MetricsSchema,
    DebugSchema,
} from "./state";
import {
    mapCompanyOverviewToMetrics,
    buildSummaryFromCompanyOverview,
} from "@/lib/graphs/portfolio-advisor/data-metrics-helpers";
import { getStockData } from "@/lib/database/stock-data";
import type { ApiMode } from "@/lib/types/api";

/**
 * data_metrics node
 *
 * Responsibility:
 * - For each allowed ticker, fetch CompanyOverview (DB + Alpha Vantage)
 * - Normalize into metrics.by_ticker[ticker]
 * - Optionally build text summaries_by_ticker[ticker]
 * - Append debug lines
 */
export async function dataMetricsNode(
    state: IntakePlannerStateType,
    config?: RunnableConfig
): Promise<Partial<IntakePlannerStateType>> {
    // 1) Decide which tickers to load
    const universeTickers = state.universe?.allowed_tickers ?? [];
    const extraTickers = state.tickersToResearchInput ?? [];

    const all = [...universeTickers, ...extraTickers];
    const uniqueTickers = Array.from(new Set(all)).filter(Boolean);

    if (uniqueTickers.length === 0) {
        const prev = state.debug?.trace ?? [];
        const debug = DebugSchema.parse({
            trace: [...prev, "data_metrics: no tickers to fetch (skipping)"],
        });
        return { debug };
    }

    // Optional mode: let config.configurable.mode drive "test" vs "live"
    const mode: ApiMode | undefined =
        (config?.configurable as any)?.mode ?? "test";

    // If you later want to log into your graph logger, you can pass a logger here.
    const logger = (msg: string) => {
        // For now, just console.log; later we can pipe into graph-logger.
        console.log(msg);
    };

    const byTicker: Record<string, any> = {};
    const summariesByTicker: Record<string, string> = {};
    const errors: string[] = [];

    // 2) Fetch data for each ticker
    for (const raw of uniqueTickers) {
        const ticker = raw.toUpperCase();
        try {
            const company = await getStockData(ticker, mode, logger);

            if (!company) {
                errors.push(`data_metrics: no data returned for ${ticker}`);
                continue;
            }

            const metrics = mapCompanyOverviewToMetrics(company);
            const summary = buildSummaryFromCompanyOverview(company);

            byTicker[ticker] = metrics;
            summariesByTicker[ticker] = summary;
        } catch (err: any) {
            errors.push(
                `data_metrics: error fetching ${ticker}: ${err?.message ?? String(err)
                }`
            );
        }
    }

    // 3) Build metrics object + debug trace
    const metrics = MetricsSchema.parse({
        by_ticker: byTicker,
        summaries_by_ticker:
            Object.keys(summariesByTicker).length > 0
                ? summariesByTicker
                : undefined,
    });

    const prevTrace = state.debug?.trace ?? [];
    const lines = [
        ...prevTrace,
        `data_metrics: fetched metrics for ${Object.keys(byTicker).length}/${uniqueTickers.length} tickers (mode=${mode})`,
    ];

    for (const e of errors) {
        lines.push(`data_metrics warning: ${e}`);
    }

    const debug = DebugSchema.parse({
        trace: lines,
    });

    return {
        metrics,
        debug,
    };
}
