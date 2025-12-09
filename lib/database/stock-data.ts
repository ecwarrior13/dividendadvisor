// Stock Data Service - Adapted for Alpha Vantage + Supabase
import { createClient } from "@/utils/supabase/server";
import { mapAlphaVantageToCompany } from "@/lib/mappers/alpha-company-mapper";
import type { CompanyOverview } from "@/lib/types/db-types";
import { AlphaVantageClient } from "@/lib/api/alpha-vantage-api";
import type { ApiMode } from "@/lib/types/api";
import {
    logDbHit,
    logDbMiss,
    logDbUpsert,
    logDbError,
} from "@/lib/utils/graph-logger";

// Simplified data for LLM consumption
export interface FormattedStockData {
    basic: {
        symbol: string;
        name: string;
        sector: string;
        industry: string;
        description: string;
    };
    valuation: {
        marketCap: string;
        peRatio: number | null;
        pegRatio: number | null;
        priceToBook: number | null;
        priceToSales: number | null;
    };
    profitability: {
        eps: number | null;
        profitMargin: string;
        roe: string;
        roa: string;
    };
    growth: {
        revenueGrowthYoY: string;
        earningsGrowthYoY: string;
    };
    dividends: {
        yield: string;
        perShare: number | null;
    };
    analysts: {
        targetPrice: number | null;
        consensusRating: string;
        breakdown: {
            strongBuy: number;
            buy: number;
            hold: number;
            sell: number;
            strongSell: number;
        };
    };
    technical: {
        beta: number | null;
        week52High: number | null;
        week52Low: number | null;
        currentVs50DMA: string;
        currentVs200DMA: string;
    };
    dataAge: string;
}

/**
 * Fetch stock data - checks cache first, then Alpha Vantage if needed
 */
export async function getStockData(
    ticker: string,
    mode?: ApiMode,
    logger?: (msg: string) => void
): Promise<CompanyOverview | null> {
    const symbol = ticker.toUpperCase();
    const supabase = await createClient();
    const log = (...msgs: string[]) => msgs.forEach((m) => logger?.(m));

    try {
        // initial log
        log(`[stock-data] Checking cache for ${symbol} (mode=${mode ?? "default"})...`);

        // Step 1: Check if data exists in database
        const { data: existingData, error: fetchError } = await supabase
            .from("alph_stock_metadata")
            .select("*")
            .eq("symbol", symbol)
            .single();

        if (existingData && !fetchError) {
            // "hit" in our metadata table
            log(...logDbHit("alph_stock_metadata", symbol));

            // Check if data is fresh enough (less than 24 hours old)
            const updatedAt = new Date(existingData.updated_at);
            const now = new Date();
            const hoursSinceUpdate =
                (now.getTime() - updatedAt.getTime()) / (1000 * 60 * 60);

            if (hoursSinceUpdate < 24 || mode === "test") {
                const msg = `[stock-data] Using cached data for ${symbol} (${hoursSinceUpdate.toFixed(
                    1
                )}h old, mode=${mode})`;
                console.log(msg);
                log(msg);
                return existingData as CompanyOverview;
            }

            const staleMsg = `[stock-data] Data for ${symbol} is stale (${hoursSinceUpdate.toFixed(
                1
            )}h old), fetching fresh data...`;
            console.log(staleMsg);
            log(staleMsg);
        } else {
            // no row or fetch error - treat as "miss"
            log(...logDbMiss("alph_stock_metadata", symbol));
        }

        // Step 2: Data doesn't exist or is stale - fetch from Alpha Vantage
        log(`[stock-data] Fetching fresh data for ${symbol} from Alpha Vantage...`);
        console.log(`[stock-data] Fetching fresh data for ${symbol} from Alpha Vantage...`);

        const alphaVantage = new AlphaVantageClient();
        const freshData = await alphaVantage.getCompanyOverview(
            ticker,
            mode || "test"
        );
        const companyData = mapAlphaVantageToCompany(freshData);

        if (!freshData) {
            const errMsg = `[stock-data] Could not fetch data for ${symbol} from Alpha Vantage`;
            console.log(errMsg);
            log(errMsg);
            // Return stale data if available, better than nothing
            return (existingData as CompanyOverview) || null;
        }

        // Step 3: Upsert to database
        const { data: result, error: upsertError } = await supabase
            .from("alph_stock_metadata")
            .upsert(companyData, { onConflict: "symbol" })
            .select()
            .single();

        if (upsertError) {
            const upsertMsg = `[stock-data] Error upserting ${symbol} to database: ${upsertError.message}`;
            console.error(upsertMsg, upsertError);
            log(...logDbError("alph_stock_metadata", upsertError, symbol));
            // Still return the fresh data even if save failed
            return companyData;
        }

        const savedMsg = `[stock-data] Saved fresh data for ${symbol} to database`;
        console.log(savedMsg);
        log(...logDbUpsert("alph_stock_metadata", symbol));
        log(savedMsg);

        return result as CompanyOverview;
    } catch (error: any) {
        const msg = `[stock-data] Error fetching stock data for ${symbol}: ${String(
            error?.message ?? error
        )}`;
        console.error(msg, error);
        log(...logDbError("alph_stock_metadata", error, symbol));
        log(msg);
        return null;
    }
}

/**
 * Fetch data from Alpha Vantage API
 */
async function fetchFromAlphaVantage(symbol: string): Promise<CompanyOverview | null> {
    try {
        const apiKey = process.env.ALPHA_VANTAGE_API_KEY;

        if (!apiKey) {
            console.error("ALPHA_VANTAGE_API_KEY not found in environment variables");
            return null;
        }

        const url = `https://www.alphavantage.co/query?function=OVERVIEW&symbol=${symbol}&apikey=${apiKey}`;

        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Alpha Vantage API returned ${response.status}`);
        }

        const rawData = await response.json();

        // Check for API errors
        if (rawData.Note) {
            console.error("Alpha Vantage rate limit reached:", rawData.Note);
            return null;
        }

        if (rawData.Error || rawData["Error Message"]) {
            console.error("Alpha Vantage error:", rawData.Error || rawData["Error Message"]);
            return null;
        }

        // Check if data is empty (invalid symbol)
        if (!rawData.Symbol) {
            console.error(`No data returned for symbol: ${symbol}`);
            return null;
        }

        // Map Alpha Vantage response to our database schema
        const mappedData = mapAlphaVantageToCompany(rawData);

        return mappedData;
    } catch (error) {
        console.error(`Error fetching from Alpha Vantage for ${symbol}:`, error);
        return null;
    }
}

/**
 * Format raw data into a clean structure for LLM consumption
 */
export function formatStockDataForLLM(data: CompanyOverview): FormattedStockData {
    // Helper to format large numbers
    const formatMarketCap = (num: number | null | undefined): string => {
        if (!num) return "N/A";
        if (num >= 1e12) return `$${(num / 1e12).toFixed(2)}T`;
        if (num >= 1e9) return `$${(num / 1e9).toFixed(2)}B`;
        if (num >= 1e6) return `$${(num / 1e6).toFixed(2)}M`;
        return `$${num.toLocaleString()}`;
    };

    const formatPercent = (num: number | null | undefined): string => {
        if (num === null || num === undefined) return "N/A";
        return `${(num * 100).toFixed(2)}%`;
    };

    // Calculate consensus rating
    const totalRatings =
        (data.analyst_rating_strong_buy || 0) +
        (data.analyst_rating_buy || 0) +
        (data.analyst_rating_hold || 0) +
        (data.analyst_rating_sell || 0) +
        (data.analyst_rating_strong_sell || 0);

    const avgRating =
        totalRatings > 0
            ? ((data.analyst_rating_strong_buy || 0) * 5 +
                (data.analyst_rating_buy || 0) * 4 +
                (data.analyst_rating_hold || 0) * 3 +
                (data.analyst_rating_sell || 0) * 2 +
                (data.analyst_rating_strong_sell || 0) * 1) /
            totalRatings
            : 3;

    const consensusRating =
        avgRating >= 4.5
            ? "Strong Buy"
            : avgRating >= 3.5
                ? "Buy"
                : avgRating >= 2.5
                    ? "Hold"
                    : avgRating >= 1.5
                        ? "Sell"
                        : "Strong Sell";

    // Calculate data age
    const updatedAt = data.updated_at ? new Date(data.updated_at) : new Date();
    const now = new Date();
    const hoursAgo = Math.floor((now.getTime() - updatedAt.getTime()) / (1000 * 60 * 60));
    const dataAge =
        hoursAgo < 1
            ? "Less than 1 hour ago"
            : hoursAgo < 24
                ? `${hoursAgo} hours ago`
                : `${Math.floor(hoursAgo / 24)} days ago`;

    return {
        basic: {
            symbol: data.symbol || "",
            name: data.name || "Unknown",
            sector: data.sector || "N/A",
            industry: data.industry || "N/A",
            description: data.description || "No description available",
        },
        valuation: {
            marketCap: formatMarketCap(data.market_capitalization),
            peRatio: data.pe_ratio || null,
            pegRatio: data.peg_ratio || null,
            priceToBook: data.price_to_book_ratio || null,
            priceToSales: data.price_to_sales_ratio_ttm || null,
        },
        profitability: {
            eps: data.eps || null,
            profitMargin: formatPercent(data.profit_margin),
            roe: formatPercent(data.return_on_equity_ttm),
            roa: formatPercent(data.return_on_assets_ttm),
        },
        growth: {
            revenueGrowthYoY: formatPercent(data.quarterly_revenue_growth_yoy),
            earningsGrowthYoY: formatPercent(data.quarterly_earnings_growth_yoy),
        },
        dividends: {
            yield: formatPercent(data.dividend_yield),
            perShare: data.dividend_per_share || null,
        },
        analysts: {
            targetPrice: data.analyst_target_price || null,
            consensusRating,
            breakdown: {
                strongBuy: data.analyst_rating_strong_buy || 0,
                buy: data.analyst_rating_buy || 0,
                hold: data.analyst_rating_hold || 0,
                sell: data.analyst_rating_sell || 0,
                strongSell: data.analyst_rating_strong_sell || 0,
            },
        },
        technical: {
            beta: data.beta || null,
            week52High: data.week_52_high || null,
            week52Low: data.week_52_low || null,
            currentVs50DMA: data.day_50_moving_average
                ? `Price vs 50 DMA available`
                : "N/A",
            currentVs200DMA: data.day_200_moving_average
                ? `Price vs 200 DMA available`
                : "N/A",
        },
        dataAge,
    };
}

/**
 * Create a formatted text summary for LLM prompts
 */
export function createStockDataSummary(formattedData: FormattedStockData): string {
    return `
COMPANY OVERVIEW:
- Name: ${formattedData.basic.name} (${formattedData.basic.symbol})
- Sector: ${formattedData.basic.sector}
- Industry: ${formattedData.basic.industry}
- Description: ${formattedData.basic.description}

VALUATION METRICS:
- Market Cap: ${formattedData.valuation.marketCap}
- P/E Ratio: ${formattedData.valuation.peRatio ?? "N/A"}
- PEG Ratio: ${formattedData.valuation.pegRatio ?? "N/A"}
- Price/Book: ${formattedData.valuation.priceToBook ?? "N/A"}
- Price/Sales: ${formattedData.valuation.priceToSales ?? "N/A"}

PROFITABILITY:
- EPS: ${formattedData.profitability.eps ? `$${formattedData.profitability.eps}` : "N/A"}
- Profit Margin: ${formattedData.profitability.profitMargin}
- Return on Equity: ${formattedData.profitability.roe}
- Return on Assets: ${formattedData.profitability.roa}

GROWTH:
- Revenue Growth (YoY): ${formattedData.growth.revenueGrowthYoY}
- Earnings Growth (YoY): ${formattedData.growth.earningsGrowthYoY}

DIVIDENDS:
- Dividend Yield: ${formattedData.dividends.yield}
- Dividend Per Share: ${formattedData.dividends.perShare ? `$${formattedData.dividends.perShare}` : "N/A"}

ANALYST RATINGS:
- Consensus: ${formattedData.analysts.consensusRating}
- Target Price: ${formattedData.analysts.targetPrice ? `$${formattedData.analysts.targetPrice}` : "N/A"}
- Ratings Breakdown: ${formattedData.analysts.breakdown.strongBuy} Strong Buy, ${formattedData.analysts.breakdown.buy} Buy, ${formattedData.analysts.breakdown.hold} Hold, ${formattedData.analysts.breakdown.sell} Sell, ${formattedData.analysts.breakdown.strongSell} Strong Sell

TECHNICAL INDICATORS:
- Beta: ${formattedData.technical.beta ?? "N/A"}
- 52-Week Range: ${formattedData.technical.week52Low ? `$${formattedData.technical.week52Low}` : "N/A"} - ${formattedData.technical.week52High ? `$${formattedData.technical.week52High}` : "N/A"}

Data Age: ${formattedData.dataAge}
`.trim();
}
