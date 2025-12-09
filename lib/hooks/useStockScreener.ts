// lib/hooks/useStockScreener.ts
// Hook for screening dividend stocks by various criteria

'use client';

import { useState, useCallback } from 'react';
import { createClient } from '@/utils/supabase/client';

// ==========================================
// Types
// ==========================================

export interface ScreenerFilters {
    // Dividend filters
    minYield?: number;
    maxYield?: number;
    dividendFrequency?: string[];

    // Valuation filters
    maxPE?: number;
    minPE?: number;
    maxPriceToBook?: number;

    // Size filters
    minMarketCap?: number;
    maxMarketCap?: number;

    // Sector/Industry
    sectors?: string[];
    industries?: string[];

    // Quality filters
    minProfitMargin?: number;

    // Sort
    sortBy?: 'dividend_yield' | 'market_capitalization' | 'pe_ratio' | 'name';
    sortOrder?: 'asc' | 'desc';

    // Pagination
    limit?: number;
    offset?: number;
}

export interface ScreenerResult {
    symbol: string;
    name: string;
    sector: string | null;
    industry: string | null;
    exchange: string | null;

    // Price data
    currentPrice: number | null;
    week52High: number | null;
    week52Low: number | null;

    // Valuation
    marketCap: number | null;
    peRatio: number | null;
    priceToBook: number | null;

    // Dividend data
    dividendYield: number | null;
    dividendPerShare: number | null;
    exDividendDate: string | null;
    dividendFrequency: string;

    // Quality metrics
    profitMargin: number | null;

    // For selection/comparison
    selected?: boolean;
}

export interface ScreenerState {
    results: ScreenerResult[];
    totalCount: number;
    loading: boolean;
    error: string | null;
}

// Available sectors from your data
export const SECTORS = [
    'Technology',
    'Healthcare',
    'Financials',
    'Consumer Cyclical',
    'Consumer Defensive',
    'Energy',
    'Industrials',
    'Basic Materials',
    'Real Estate',
    'Utilities',
    'Communication Services',
] as const;

// Dividend frequency options
export const DIVIDEND_FREQUENCIES = [
    'Monthly',
    'Quarterly',
    'Semi-Annual',
    'Annual',
] as const;

// Market cap presets (in billions)
export const MARKET_CAP_PRESETS = {
    mega: { min: 200_000_000_000, label: 'Mega Cap (>$200B)' },
    large: { min: 10_000_000_000, max: 200_000_000_000, label: 'Large Cap ($10B-$200B)' },
    mid: { min: 2_000_000_000, max: 10_000_000_000, label: 'Mid Cap ($2B-$10B)' },
    small: { min: 300_000_000, max: 2_000_000_000, label: 'Small Cap ($300M-$2B)' },
    micro: { max: 300_000_000, label: 'Micro Cap (<$300M)' },
} as const;

// ==========================================
// Main Hook
// ==========================================

export function useStockScreener() {
    const [state, setState] = useState<ScreenerState>({
        results: [],
        totalCount: 0,
        loading: false,
        error: null,
    });

    const [filters, setFilters] = useState<ScreenerFilters>({
        minYield: 0,
        sortBy: 'dividend_yield',
        sortOrder: 'desc',
        limit: 50,
    });

    const runScreener = useCallback(async (customFilters?: ScreenerFilters) => {
        const activeFilters = customFilters || filters;

        setState(prev => ({ ...prev, loading: true, error: null }));

        try {
            const supabase = createClient();

            // Build base query
            let query = supabase
                .from('alph_stock_metadata')
                .select(`
          symbol,
          name,
          sector,
          industry,
          exchange,
          market_capitalization,
          pe_ratio,
          price_to_book_ratio,
          dividend_yield,
          dividend_per_share,
          ex_dividend_date,
          profit_margin,
          week_52_high,
          week_52_low
        `, { count: 'exact' });

            // Apply filters

            // Must have dividend yield > 0 for dividend screener
            if (activeFilters.minYield !== undefined && activeFilters.minYield >= 0) {
                query = query.gte('dividend_yield', activeFilters.minYield / 100);
            } else {
                query = query.gt('dividend_yield', 0);
            }

            if (activeFilters.maxYield !== undefined) {
                query = query.lte('dividend_yield', activeFilters.maxYield / 100);
            }

            // P/E filters
            if (activeFilters.minPE !== undefined) {
                query = query.gte('pe_ratio', activeFilters.minPE);
            }
            if (activeFilters.maxPE !== undefined) {
                query = query.lte('pe_ratio', activeFilters.maxPE);
            }

            // Market cap filters
            if (activeFilters.minMarketCap !== undefined) {
                query = query.gte('market_capitalization', activeFilters.minMarketCap);
            }
            if (activeFilters.maxMarketCap !== undefined) {
                query = query.lte('market_capitalization', activeFilters.maxMarketCap);
            }

            // Sector filter
            if (activeFilters.sectors && activeFilters.sectors.length > 0) {
                query = query.in('sector', activeFilters.sectors);
            }

            // Profit margin filter
            if (activeFilters.minProfitMargin !== undefined) {
                query = query.gte('profit_margin', activeFilters.minProfitMargin / 100);
            }

            // Price to book filter
            if (activeFilters.maxPriceToBook !== undefined) {
                query = query.lte('price_to_book_ratio', activeFilters.maxPriceToBook);
            }

            // Sorting
            const sortColumn = activeFilters.sortBy === 'name' ? 'name' :
                activeFilters.sortBy === 'market_capitalization' ? 'market_capitalization' :
                    activeFilters.sortBy === 'pe_ratio' ? 'pe_ratio' :
                        'dividend_yield';

            query = query.order(sortColumn, {
                ascending: activeFilters.sortOrder === 'asc',
                nullsFirst: false
            });

            // Pagination
            if (activeFilters.limit) {
                query = query.limit(activeFilters.limit);
            }
            if (activeFilters.offset) {
                query = query.range(activeFilters.offset, activeFilters.offset + (activeFilters.limit || 50) - 1);
            }

            const { data: stocks, error: stocksError, count } = await query;

            if (stocksError) throw stocksError;

            if (!stocks || stocks.length === 0) {
                setState({
                    results: [],
                    totalCount: 0,
                    loading: false,
                    error: null,
                });
                return;
            }

            // Get dividend frequencies from cache
            const symbols = stocks.map(s => s.symbol);
            const { data: freqData } = await supabase
                .from('dividend_frequency_cache')
                .select('symbol, frequency')
                .in('symbol', symbols);

            const freqMap = new Map(freqData?.map(f => [f.symbol, f.frequency]) || []);

            // Get current prices
            const { data: priceData } = await supabase
                .from('alpha_time_series_daily')
                .select('symbol, close')
                .in('symbol', symbols)
                .order('date', { ascending: false });

            // Only keep latest price per symbol
            const priceMap = new Map<string, number>();
            priceData?.forEach(p => {
                if (!priceMap.has(p.symbol)) {
                    priceMap.set(p.symbol, p.close);
                }
            });

            // Transform results
            const results: ScreenerResult[] = stocks.map(stock => ({
                symbol: stock.symbol,
                name: stock.name || stock.symbol,
                sector: stock.sector,
                industry: stock.industry,
                exchange: stock.exchange,
                currentPrice: priceMap.get(stock.symbol) || null,
                week52High: stock.week_52_high,
                week52Low: stock.week_52_low,
                marketCap: stock.market_capitalization,
                peRatio: stock.pe_ratio,
                priceToBook: stock.price_to_book_ratio,
                dividendYield: stock.dividend_yield ? stock.dividend_yield * 100 : null,
                dividendPerShare: stock.dividend_per_share,
                exDividendDate: stock.ex_dividend_date,
                dividendFrequency: freqMap.get(stock.symbol) || 'Unknown',
                profitMargin: stock.profit_margin ? stock.profit_margin * 100 : null,
            }));

            // Filter by dividend frequency if specified (done client-side since it's from cache table)
            let filteredResults = results;
            if (activeFilters.dividendFrequency && activeFilters.dividendFrequency.length > 0) {
                filteredResults = results.filter(r =>
                    activeFilters.dividendFrequency!.includes(r.dividendFrequency)
                );
            }

            setState({
                results: filteredResults,
                totalCount: count || filteredResults.length,
                loading: false,
                error: null,
            });

        } catch (err) {
            console.error('Screener error:', err);
            setState(prev => ({
                ...prev,
                loading: false,
                error: err instanceof Error ? err.message : 'Failed to run screener',
            }));
        }
    }, [filters]);

    const updateFilters = useCallback((newFilters: Partial<ScreenerFilters>) => {
        setFilters(prev => ({ ...prev, ...newFilters }));
    }, []);

    const resetFilters = useCallback(() => {
        setFilters({
            minYield: 0,
            sortBy: 'dividend_yield',
            sortOrder: 'desc',
            limit: 50,
        });
    }, []);

    return {
        ...state,
        filters,
        updateFilters,
        resetFilters,
        runScreener,
    };
}

// ==========================================
// Preset Screeners
// ==========================================

export const PRESET_SCREENERS: { name: string; description: string; filters: ScreenerFilters }[] = [
    {
        name: 'High Yield',
        description: 'Stocks yielding 4%+ with P/E under 25',
        filters: {
            minYield: 4,
            maxPE: 25,
            sortBy: 'dividend_yield',
            sortOrder: 'desc',
        },
    },
    {
        name: 'Dividend Aristocrats Style',
        description: 'Large caps with 2%+ yield and strong margins',
        filters: {
            minYield: 2,
            minMarketCap: 10_000_000_000,
            minProfitMargin: 10,
            sortBy: 'dividend_yield',
            sortOrder: 'desc',
        },
    },
    {
        name: 'Monthly Payers',
        description: 'Stocks that pay dividends monthly',
        filters: {
            minYield: 0,
            dividendFrequency: ['Monthly'],
            sortBy: 'dividend_yield',
            sortOrder: 'desc',
        },
    },
    {
        name: 'REITs',
        description: 'Real Estate Investment Trusts',
        filters: {
            sectors: ['Real Estate'],
            minYield: 3,
            sortBy: 'dividend_yield',
            sortOrder: 'desc',
        },
    },
    {
        name: 'Value Dividends',
        description: 'Low P/E, low P/B dividend payers',
        filters: {
            minYield: 2,
            maxPE: 15,
            maxPriceToBook: 2,
            sortBy: 'pe_ratio',
            sortOrder: 'asc',
        },
    },
    {
        name: 'Mega Cap Income',
        description: 'Largest companies with dividends',
        filters: {
            minYield: 1,
            minMarketCap: 200_000_000_000,
            sortBy: 'market_capitalization',
            sortOrder: 'desc',
        },
    },
];