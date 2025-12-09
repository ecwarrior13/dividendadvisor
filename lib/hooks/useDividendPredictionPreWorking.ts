// lib/hooks/useDividendPrediction.ts
// Hook for fetching dividend prediction data from Alpha Vantage tables

'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/utils/supabase/client';

// ==========================================
// Types
// ==========================================

export interface DividendHistory {
    ex_dividend_date: string;
    payment_date: string | null;
    amount: number;
}

export interface DividendMetrics {
    // Basic info
    ticker: string;
    companyName: string | null;

    // Current dividend info
    mostRecentDividend: number | null;
    mostRecentExDate: string | null;
    mostRecentPaymentDate: string | null;
    annualDividend: number | null;      // Forward annual (most recent × frequency)
    annualDividendTTM: number | null;   // Trailing 12-month actual
    dividendFrequency: 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'irregular' | null;

    // Price and yield
    currentPrice: number | null;
    currentYield: number | null;        // Based on forward annual dividend

    // Dividend history for calculations
    dividendHistory: DividendHistory[];

    // Growth rates (calculated from history)
    dividendGrowth: {
        oneYear: number | null;
        threeYear: number | null;
        fiveYear: number | null;
    };

    // EPS data
    eps: {
        ttm: number | null;  // Trailing twelve months
        oneYear: number | null;
        threeYear: number | null;
        fiveYear: number | null;
    };

    // Payout ratio
    payoutRatio: number | null;

    // Data availability flags
    hasData: boolean;
    hasDividendHistory: boolean;
    hasEpsData: boolean;
    hasPriceData: boolean;
}

// ==========================================
// Main Hook
// ==========================================

export function useDividendPrediction(ticker: string | null) {
    const [data, setData] = useState<DividendMetrics | null>(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        if (!ticker) {
            setData(null);
            return;
        }

        setLoading(true);
        setError(null);

        try {
            const supabase = createClient();
            const upperTicker = ticker.toUpperCase();

            // Fetch dividend history (last 10 years of dividends)
            const { data: dividends, error: divError } = await supabase
                .from('alpha_dividends')
                .select('ex_dividend_date, payment_date, amount')
                .eq('symbol', upperTicker)
                .order('ex_dividend_date', { ascending: false })
                .limit(100);

            if (divError) {
                console.error('Error fetching dividends:', divError);
            }

            // Fetch current price
            const { data: priceData, error: priceError } = await supabase
                .from('alpha_time_series_daily')
                .select('close, date')
                .eq('symbol', upperTicker)
                .order('date', { ascending: false })
                .limit(1)
                .single();

            if (priceError && priceError.code !== 'PGRST116') {
                console.error('Error fetching price:', priceError);
            }

            // Fetch company name from metadata
            const { data: metadata, error: metaError } = await supabase
                .from('alph_stock_metadata')
                .select('name')
                .eq('symbol', upperTicker)
                .single();

            if (metaError && metaError.code !== 'PGRST116') {
                console.error('Error fetching metadata:', metaError);
            }

            // Fetch EPS data - quarterly for TTM, annual for historical comparison
            const { data: quarterlyEpsData, error: qEpsError } = await supabase
                .from('alpha_earnings')
                .select('fiscal_date_ending, reported_eps, report_type')
                .eq('symbol', upperTicker)
                .eq('report_type', 'quarterly')
                .order('fiscal_date_ending', { ascending: false })
                .limit(20);

            if (qEpsError) {
                console.error('Error fetching quarterly EPS:', qEpsError);
            }

            // Also fetch annual for historical comparison (3-year, 5-year ago)
            const { data: annualEpsData, error: aEpsError } = await supabase
                .from('alpha_earnings')
                .select('fiscal_date_ending, reported_eps, report_type')
                .eq('symbol', upperTicker)
                .eq('report_type', 'annual')
                .order('fiscal_date_ending', { ascending: false })
                .limit(10);

            if (aEpsError) {
                console.error('Error fetching annual EPS:', aEpsError);
            }

            // Calculate metrics
            const metrics = calculateMetrics(
                upperTicker,
                dividends || [],
                priceData?.close || null,
                metadata?.name || null,
                quarterlyEpsData || [],
                annualEpsData || []
            );

            setData(metrics);
        } catch (err) {
            console.error('Error in useDividendPrediction:', err);
            setError(err instanceof Error ? err.message : 'Failed to fetch data');
        } finally {
            setLoading(false);
        }
    }, [ticker]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return { data, loading, error, refetch: fetchData };
}

// ==========================================
// Calculation Functions
// ==========================================

function calculateMetrics(
    ticker: string,
    dividends: { ex_dividend_date: string; payment_date: string | null; amount: number }[],
    currentPrice: number | null,
    companyName: string | null,
    quarterlyEpsData: { fiscal_date_ending: string; reported_eps: number | null }[],
    annualEpsData: { fiscal_date_ending: string; reported_eps: number | null }[]
): DividendMetrics {

    const hasDividendHistory = dividends.length > 0;
    const hasEpsData = quarterlyEpsData.length > 0 || annualEpsData.length > 0;
    const hasPriceData = currentPrice !== null;

    // Most recent dividend
    const mostRecentDividend = dividends.length > 0 ? dividends[0].amount : null;
    const mostRecentExDate = dividends.length > 0 ? dividends[0].ex_dividend_date : null;
    const mostRecentPaymentDate = dividends.length > 0 ? dividends[0].payment_date : null;

    // Determine dividend frequency
    const frequency = determineDividendFrequency(dividends);

    // Calculate annual dividend (both forward and TTM)
    const { forward: annualDividend, ttm: annualDividendTTM } = calculateAnnualDividend(dividends, frequency);

    // Calculate current yield (based on forward annual dividend)
    const currentYield = (annualDividend && currentPrice && currentPrice > 0)
        ? (annualDividend / currentPrice) * 100
        : null;

    // Calculate dividend growth rates
    const dividendGrowth = calculateDividendGrowth(dividends, frequency);

    // Extract EPS data - use quarterly for TTM, annual for historical
    const eps = extractEpsMetrics(quarterlyEpsData, annualEpsData);

    // Calculate payout ratio (forward annual dividend / TTM EPS)
    const payoutRatio = (annualDividend && eps.ttm && eps.ttm > 0)
        ? (annualDividend / eps.ttm) * 100
        : null;

    // Format dividend history
    const dividendHistory: DividendHistory[] = dividends.map(d => ({
        ex_dividend_date: d.ex_dividend_date,
        payment_date: d.payment_date,
        amount: d.amount,
    }));

    return {
        ticker,
        companyName,
        mostRecentDividend,
        mostRecentExDate,
        mostRecentPaymentDate,
        annualDividend,
        annualDividendTTM,
        dividendFrequency: frequency,
        currentPrice,
        currentYield,
        dividendHistory,
        dividendGrowth,
        eps,
        payoutRatio,
        hasData: hasDividendHistory || hasEpsData || hasPriceData,
        hasDividendHistory,
        hasEpsData,
        hasPriceData,
    };
}

function determineDividendFrequency(
    dividends: { ex_dividend_date: string }[]
): 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'irregular' | null {
    if (dividends.length < 2) return null;

    // Look at the last 2 years of dividends
    const twoYearsAgo = new Date();
    twoYearsAgo.setFullYear(twoYearsAgo.getFullYear() - 2);

    const recentDividends = dividends.filter(
        d => new Date(d.ex_dividend_date) >= twoYearsAgo
    );

    if (recentDividends.length < 2) return null;

    // Count dividends per year
    const dividendsPerYear = recentDividends.length / 2;

    if (dividendsPerYear >= 10) return 'monthly';
    if (dividendsPerYear >= 3.5) return 'quarterly';
    if (dividendsPerYear >= 1.5) return 'semi-annual';
    if (dividendsPerYear >= 0.8) return 'annual';
    return 'irregular';
}

function calculateAnnualDividend(
    dividends: { ex_dividend_date: string; amount: number }[],
    frequency: 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'irregular' | null
): { forward: number | null; ttm: number | null } {
    if (dividends.length === 0) return { forward: null, ttm: null };

    const mostRecent = dividends[0].amount;

    // Calculate FORWARD annual dividend (most recent × frequency)
    let forward: number | null = null;
    switch (frequency) {
        case 'monthly':
            forward = mostRecent * 12;
            break;
        case 'quarterly':
            forward = mostRecent * 4;
            break;
        case 'semi-annual':
            forward = mostRecent * 2;
            break;
        case 'annual':
            forward = mostRecent;
            break;
        default:
            // Default to quarterly for unknown frequency
            forward = mostRecent * 4;
    }

    // Calculate TTM (Trailing Twelve Month) - actual dividends paid
    const oneYearAgo = new Date();
    oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1);

    const lastYearDividends = dividends.filter(
        d => new Date(d.ex_dividend_date) >= oneYearAgo
    );

    const ttm = lastYearDividends.length > 0
        ? lastYearDividends.reduce((sum, d) => sum + d.amount, 0)
        : null;

    return { forward, ttm };
}

function calculateDividendGrowth(
    dividends: { ex_dividend_date: string; amount: number }[],
    frequency: 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'irregular' | null
): { oneYear: number | null; threeYear: number | null; fiveYear: number | null } {

    if (dividends.length < 2) {
        return { oneYear: null, threeYear: null, fiveYear: null };
    }

    // Helper to get annual dividend for a specific year
    const getAnnualDividendForYear = (yearsAgo: number): number | null => {
        const startDate = new Date();
        startDate.setFullYear(startDate.getFullYear() - yearsAgo - 1);
        const endDate = new Date();
        endDate.setFullYear(endDate.getFullYear() - yearsAgo);

        const yearDividends = dividends.filter(d => {
            const date = new Date(d.ex_dividend_date);
            return date >= startDate && date < endDate;
        });

        if (yearDividends.length === 0) return null;
        return yearDividends.reduce((sum, d) => sum + d.amount, 0);
    };

    // Current year annual dividend
    const currentAnnual = getAnnualDividendForYear(0);

    // Calculate CAGR for different periods
    const calculateCAGR = (years: number): number | null => {
        const pastAnnual = getAnnualDividendForYear(years);
        if (!currentAnnual || !pastAnnual || pastAnnual <= 0) return null;
        return ((Math.pow(currentAnnual / pastAnnual, 1 / years) - 1) * 100);
    };

    return {
        oneYear: calculateCAGR(1),
        threeYear: calculateCAGR(3),
        fiveYear: calculateCAGR(5),
    };
}

function extractEpsMetrics(
    quarterlyEpsData: { fiscal_date_ending: string; reported_eps: number | null }[],
    annualEpsData: { fiscal_date_ending: string; reported_eps: number | null }[]
): { ttm: number | null; oneYear: number | null; threeYear: number | null; fiveYear: number | null } {

    // Calculate TTM EPS from last 4 quarters
    let ttm: number | null = null;

    if (quarterlyEpsData.length >= 4) {
        // Sum the last 4 quarters
        const last4Quarters = quarterlyEpsData.slice(0, 4);
        const sum = last4Quarters.reduce((total, q) => {
            const eps = q.reported_eps;
            if (eps !== null) {
                return total + Number(eps);
            }
            return total;
        }, 0);

        // Only set TTM if we have valid data for all 4 quarters
        const validQuarters = last4Quarters.filter(q => q.reported_eps !== null).length;
        if (validQuarters === 4) {
            ttm = sum;
        }
    }

    // Fallback to most recent annual if no quarterly data
    if (ttm === null && annualEpsData.length > 0 && annualEpsData[0].reported_eps !== null) {
        ttm = Number(annualEpsData[0].reported_eps);
    }

    // For historical comparison, use annual data
    // oneYear = most recent annual (for reference)
    const oneYear = annualEpsData.length > 0 && annualEpsData[0].reported_eps !== null
        ? Number(annualEpsData[0].reported_eps)
        : null;

    // threeYear = annual from ~3 years ago (index 2 or 3 depending on data)
    const threeYear = annualEpsData.length > 2 && annualEpsData[2].reported_eps !== null
        ? Number(annualEpsData[2].reported_eps)
        : null;

    // fiveYear = annual from ~5 years ago (index 4 or 5 depending on data)
    const fiveYear = annualEpsData.length > 4 && annualEpsData[4].reported_eps !== null
        ? Number(annualEpsData[4].reported_eps)
        : null;

    return { ttm, oneYear, threeYear, fiveYear };
}

// ==========================================
// Utility Functions
// ==========================================

export function formatDividendFrequency(
    frequency: 'monthly' | 'quarterly' | 'semi-annual' | 'annual' | 'irregular' | null
): string {
    switch (frequency) {
        case 'monthly': return 'Monthly';
        case 'quarterly': return 'Quarterly';
        case 'semi-annual': return 'Semi-Annual';
        case 'annual': return 'Annual';
        case 'irregular': return 'Irregular';
        default: return 'Unknown';
    }
}

export function getPayoutRatioStatus(ratio: number | null): {
    label: string;
    color: string;
    description: string;
} {
    if (ratio === null) {
        return { label: 'Unknown', color: 'text-muted-foreground', description: 'Insufficient data' };
    }
    if (ratio < 30) {
        return { label: 'Very Low', color: 'text-green-600', description: 'Significant room for growth' };
    }
    if (ratio < 50) {
        return { label: 'Sustainable', color: 'text-green-600', description: 'Very sustainable with growth potential' };
    }
    if (ratio < 70) {
        return { label: 'Moderate', color: 'text-blue-600', description: 'Sustainable with some growth room' };
    }
    if (ratio < 90) {
        return { label: 'High', color: 'text-yellow-600', description: 'Limited room for growth' };
    }
    return { label: 'Very High', color: 'text-red-600', description: 'At risk - may not be sustainable' };
}