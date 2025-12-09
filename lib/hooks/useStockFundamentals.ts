// lib/hooks/useStockFundamentals.ts
// Hook for fetching and computing stock fundamental metrics

'use client';

import { useState, useCallback } from 'react';
import { createClient } from '@/utils/supabase/client';

// ==========================================
// Types
// ==========================================

export interface FinancialYear {
    year: number;
    fiscalDateEnding: string;
    revenue: number;
    costOfRevenue: number;
    grossProfit: number;
    grossProfitRatio: number;
    netIncome: number;
    netIncomeRatio: number;
    operatingIncome: number | null;
    ebitda: number | null;
}

export interface EarningsYear {
    year: number;
    eps: number;
    reportedDate: string | null;
}

export interface DividendMetrics {
    currentYield: number | null;
    dividendPerShare: number | null;
    payoutRatio: number | null;
    fiveYearGrowthRate: number | null;
    consecutiveYears: number | null;
    frequency: string;
}

export interface StockFundamentalsData {
    ticker: string;
    companyName: string;
    sector: string | null;
    industry: string | null;
    currentPrice: number | null;
    marketCap: number | null;
    peRatio: number | null;

    // Financial data (oldest to newest for charts)
    financials: FinancialYear[];
    earnings: EarningsYear[];

    // Computed metrics
    metrics: {
        revenue5YrCAGR: number | null;
        revenue10YrCAGR: number | null;
        netIncome5YrCAGR: number | null;
        netIncome10YrCAGR: number | null;
        lastYearGPR: number | null;
        avg5YrGPR: number | null;
        avg10YrGPR: number | null;
        eps5YrCAGR: number | null;
        eps10YrCAGR: number | null;
    };

    // Dividend specific
    dividendMetrics: DividendMetrics;
}

// ==========================================
// Helper Functions
// ==========================================

function calculateCAGR(startValue: number | null, endValue: number | null, years: number): number | null {
    if (!startValue || !endValue || startValue <= 0 || endValue <= 0 || years <= 0) {
        return null;
    }
    return (Math.pow(endValue / startValue, 1 / years) - 1) * 100;
}

function safeNumber(value: unknown): number {
    if (value === null || value === undefined) return 0;
    const num = Number(value);
    return isNaN(num) ? 0 : num;
}

// ==========================================
// Main Hook
// ==========================================

export function useStockFundamentals() {
    const [data, setData] = useState<StockFundamentalsData | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchFundamentals = useCallback(async (ticker: string) => {
        if (!ticker.trim()) {
            setError('Please enter a ticker symbol');
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const supabase = createClient();
            const upperTicker = ticker.toUpperCase().trim();

            // Fetch all data in parallel
            const [metadataResult, incomeResult, earningsResult, priceResult, dividendsResult, freqResult] = await Promise.all([
                // Company metadata
                supabase
                    .from('alph_stock_metadata')
                    .select('*')
                    .eq('symbol', upperTicker)
                    .single(),

                // Income statements (annual, last 10 years)
                supabase
                    .from('alpha_income_statement')
                    .select('*')
                    .eq('symbol', upperTicker)
                    .eq('report_type', 'annual')
                    .order('fiscal_date_ending', { ascending: false })
                    .limit(10),

                // Earnings (annual)
                supabase
                    .from('alpha_earnings')
                    .select('*')
                    .eq('symbol', upperTicker)
                    .eq('report_type', 'annual')
                    .order('fiscal_date_ending', { ascending: false })
                    .limit(10),

                // Current price
                supabase
                    .from('alpha_time_series_daily')
                    .select('close, date')
                    .eq('symbol', upperTicker)
                    .order('date', { ascending: false })
                    .limit(1)
                    .single(),

                // Dividend history (for growth calculation)
                supabase
                    .from('alpha_dividends')
                    .select('*')
                    .eq('symbol', upperTicker)
                    .order('ex_dividend_date', { ascending: false })
                    .limit(50),

                // Dividend frequency from cache
                supabase
                    .from('dividend_frequency_cache')
                    .select('*')
                    .eq('symbol', upperTicker)
                    .single(),
            ]);

            // Check if we have data
            if (!metadataResult.data && (!incomeResult.data || incomeResult.data.length === 0)) {
                setError(`No data found for ticker: ${upperTicker}`);
                setLoading(false);
                return;
            }

            const metadata = metadataResult.data;
            const incomeStatements = incomeResult.data || [];
            const earningsData = earningsResult.data || [];
            const currentPrice = priceResult.data?.close || null;
            const dividends = dividendsResult.data || [];
            const freqData = freqResult.data;

            // Transform income statements to financials array (oldest to newest for charts)
            const financials: FinancialYear[] = incomeStatements
                .map(stmt => {
                    const revenue = safeNumber(stmt.total_revenue);
                    const costOfRevenue = safeNumber(stmt.cost_of_revenue);
                    const grossProfit = safeNumber(stmt.gross_profit);
                    const netIncome = safeNumber(stmt.net_income);

                    return {
                        year: new Date(stmt.fiscal_date_ending).getFullYear(),
                        fiscalDateEnding: stmt.fiscal_date_ending,
                        revenue,
                        costOfRevenue,
                        grossProfit,
                        grossProfitRatio: revenue > 0 ? grossProfit / revenue : 0,
                        netIncome,
                        netIncomeRatio: revenue > 0 ? netIncome / revenue : 0,
                        operatingIncome: stmt.operating_income,
                        ebitda: stmt.ebitda,
                    };
                })
                .reverse(); // Oldest to newest

            // Transform earnings data
            const earnings: EarningsYear[] = earningsData
                .map(e => ({
                    year: new Date(e.fiscal_date_ending).getFullYear(),
                    eps: safeNumber(e.reported_eps),
                    reportedDate: e.reported_date,
                }))
                .reverse(); // Oldest to newest

            // Calculate metrics
            const recentFinancials = [...financials].reverse(); // Most recent first

            let revenue5YrCAGR: number | null = null;
            let revenue10YrCAGR: number | null = null;
            let netIncome5YrCAGR: number | null = null;
            let netIncome10YrCAGR: number | null = null;

            if (financials.length >= 6) {
                revenue5YrCAGR = calculateCAGR(
                    financials[financials.length - 6]?.revenue,
                    recentFinancials[0]?.revenue,
                    5
                );
                netIncome5YrCAGR = calculateCAGR(
                    financials[financials.length - 6]?.netIncome,
                    recentFinancials[0]?.netIncome,
                    5
                );
            }

            if (financials.length >= 10) {
                revenue10YrCAGR = calculateCAGR(
                    financials[0]?.revenue,
                    recentFinancials[0]?.revenue,
                    financials.length - 1
                );
                netIncome10YrCAGR = calculateCAGR(
                    financials[0]?.netIncome,
                    recentFinancials[0]?.netIncome,
                    financials.length - 1
                );
            }

            // GPR calculations
            const lastYearGPR = recentFinancials[0]?.grossProfitRatio
                ? recentFinancials[0].grossProfitRatio * 100
                : null;

            const last5Years = recentFinancials.slice(0, 5);
            const avg5YrGPR = last5Years.length > 0
                ? (last5Years.reduce((sum, f) => sum + f.grossProfitRatio, 0) / last5Years.length) * 100
                : null;

            const avg10YrGPR = recentFinancials.length > 0
                ? (recentFinancials.reduce((sum, f) => sum + f.grossProfitRatio, 0) / recentFinancials.length) * 100
                : null;

            // EPS CAGR
            const recentEarnings = [...earnings].reverse();
            let eps5YrCAGR: number | null = null;
            let eps10YrCAGR: number | null = null;

            if (earnings.length >= 6) {
                eps5YrCAGR = calculateCAGR(
                    earnings[earnings.length - 6]?.eps,
                    recentEarnings[0]?.eps,
                    5
                );
            }
            if (earnings.length >= 10) {
                eps10YrCAGR = calculateCAGR(
                    earnings[0]?.eps,
                    recentEarnings[0]?.eps,
                    earnings.length - 1
                );
            }

            // Dividend metrics
            let fiveYearDividendGrowth: number | null = null;
            if (dividends.length > 0) {
                // Calculate annual totals
                const annualDividends = new Map<number, number>();
                dividends.forEach(d => {
                    const year = new Date(d.ex_dividend_date).getFullYear();
                    annualDividends.set(year, (annualDividends.get(year) || 0) + safeNumber(d.amount));
                });

                const years = Array.from(annualDividends.keys()).sort((a, b) => b - a);
                if (years.length >= 6) {
                    const currentYearTotal = annualDividends.get(years[0]) || 0;
                    const fiveYearsAgoTotal = annualDividends.get(years[5]) || 0;
                    fiveYearDividendGrowth = calculateCAGR(fiveYearsAgoTotal, currentYearTotal, 5);
                }
            }

            // Calculate payout ratio
            let payoutRatio: number | null = null;
            if (recentEarnings[0]?.eps && metadata?.dividend_per_share) {
                payoutRatio = (safeNumber(metadata.dividend_per_share) / recentEarnings[0].eps) * 100;
            }

            const fundamentalsData: StockFundamentalsData = {
                ticker: upperTicker,
                companyName: metadata?.name || upperTicker,
                sector: metadata?.sector || null,
                industry: metadata?.industry || null,
                currentPrice,
                marketCap: metadata?.market_capitalization || null,
                peRatio: metadata?.pe_ratio || null,
                financials,
                earnings,
                metrics: {
                    revenue5YrCAGR,
                    revenue10YrCAGR,
                    netIncome5YrCAGR,
                    netIncome10YrCAGR,
                    lastYearGPR,
                    avg5YrGPR,
                    avg10YrGPR,
                    eps5YrCAGR,
                    eps10YrCAGR,
                },
                dividendMetrics: {
                    currentYield: metadata?.dividend_yield ? safeNumber(metadata.dividend_yield) * 100 : null,
                    dividendPerShare: metadata?.dividend_per_share || null,
                    payoutRatio,
                    fiveYearGrowthRate: fiveYearDividendGrowth,
                    consecutiveYears: freqData?.consecutive_years || null,
                    frequency: freqData?.frequency || 'Unknown',
                },
            };

            setData(fundamentalsData);
        } catch (err) {
            console.error('Error fetching fundamentals:', err);
            setError(err instanceof Error ? err.message : 'Failed to fetch data');
        } finally {
            setLoading(false);
        }
    }, []);

    const clearData = useCallback(() => {
        setData(null);
        setError(null);
    }, []);

    return {
        data,
        loading,
        error,
        fetchFundamentals,
        clearData,
    };
}