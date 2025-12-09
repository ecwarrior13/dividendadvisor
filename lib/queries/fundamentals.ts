// lib/queries/fundamentals.ts
// Stock fundamentals data for analysis

import { SupabaseClient } from '@supabase/supabase-js';
import type { StockMetadata, IncomeStatement, CashFlow, Earnings } from '../types/database';

// ==========================================
// Stock Metadata / Company Overview
// ==========================================

export async function getStockMetadata(
    supabase: SupabaseClient,
    ticker: string
): Promise<StockMetadata | null> {
    const { data, error } = await supabase
        .from('alph_stock_metadata')
        .select('*')
        .eq('symbol', ticker.toUpperCase())
        .single();

    if (error) {
        console.error('Error fetching metadata:', error);
        return null;
    }

    return data as StockMetadata;
}

// ==========================================
// Income Statements (10-year history)
// ==========================================

export async function getIncomeStatements(
    supabase: SupabaseClient,
    ticker: string,
    reportType: 'annual' | 'quarterly' = 'annual',
    limit: number = 10
): Promise<IncomeStatement[]> {
    const { data, error } = await supabase
        .from('alpha_income_statement')
        .select('*')
        .eq('symbol', ticker.toUpperCase())
        .eq('report_type', reportType)
        .order('fiscal_date_ending', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching income statements:', error);
        return [];
    }

    // Return in chronological order for charts
    return (data as IncomeStatement[]).reverse();
}

// ==========================================
// Cash Flow Statements
// ==========================================

export async function getCashFlowStatements(
    supabase: SupabaseClient,
    ticker: string,
    reportType: 'annual' | 'quarterly' = 'annual',
    limit: number = 10
): Promise<CashFlow[]> {
    const { data, error } = await supabase
        .from('alpha_cash_flow')
        .select('*')
        .eq('symbol', ticker.toUpperCase())
        .eq('report_type', reportType)
        .order('fiscal_date_ending', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching cash flow:', error);
        return [];
    }

    return (data as CashFlow[]).reverse();
}

// ==========================================
// Earnings History
// ==========================================

export async function getEarningsHistory(
    supabase: SupabaseClient,
    ticker: string,
    reportType: 'annual' | 'quarterly' = 'annual',
    limit: number = 10
): Promise<Earnings[]> {
    const { data, error } = await supabase
        .from('alpha_earnings')
        .select('*')
        .eq('symbol', ticker.toUpperCase())
        .eq('report_type', reportType)
        .order('fiscal_date_ending', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error fetching earnings:', error);
        return [];
    }

    return (data as Earnings[]).reverse();
}

// ==========================================
// Full Fundamentals Package
// ==========================================

export interface FundamentalsData {
    metadata: StockMetadata | null;
    incomeStatements: IncomeStatement[];
    cashFlow: CashFlow[];
    earnings: Earnings[];
    metrics: ComputedMetrics;
}

export interface ComputedMetrics {
    revenue5YrCAGR: number | null;
    revenue10YrCAGR: number | null;
    netIncome5YrCAGR: number | null;
    netIncome10YrCAGR: number | null;
    lastYearGPR: number | null;
    avg5YrGPR: number | null;
    avg10YrGPR: number | null;
    payoutRatio: number | null;
    freeCashFlow: number | null;
    dividendCoverage: number | null;
}

export async function getFullFundamentals(
    supabase: SupabaseClient,
    ticker: string
): Promise<FundamentalsData> {
    const [metadata, incomeStatements, cashFlow, earnings] = await Promise.all([
        getStockMetadata(supabase, ticker),
        getIncomeStatements(supabase, ticker, 'annual', 10),
        getCashFlowStatements(supabase, ticker, 'annual', 10),
        getEarningsHistory(supabase, ticker, 'annual', 10),
    ]);

    // Calculate metrics
    const metrics = calculateMetrics(incomeStatements, cashFlow, metadata);

    return {
        metadata,
        incomeStatements,
        cashFlow,
        earnings,
        metrics,
    };
}

// ==========================================
// Metric Calculations
// ==========================================

function calculateCAGR(startValue: number | null, endValue: number | null, years: number): number | null {
    if (!startValue || !endValue || startValue <= 0 || years <= 0) return null;
    return (Math.pow(endValue / startValue, 1 / years) - 1) * 100;
}

function calculateMetrics(
    incomeStatements: IncomeStatement[],
    cashFlow: CashFlow[],
    metadata: StockMetadata | null
): ComputedMetrics {
    const metrics: ComputedMetrics = {
        revenue5YrCAGR: null,
        revenue10YrCAGR: null,
        netIncome5YrCAGR: null,
        netIncome10YrCAGR: null,
        lastYearGPR: null,
        avg5YrGPR: null,
        avg10YrGPR: null,
        payoutRatio: null,
        freeCashFlow: null,
        dividendCoverage: null,
    };

    if (incomeStatements.length === 0) return metrics;

    const latest = incomeStatements[incomeStatements.length - 1];
    const fiveYearsAgo = incomeStatements.length >= 6 ? incomeStatements[incomeStatements.length - 6] : null;
    const tenYearsAgo = incomeStatements[0];

    // Revenue CAGR
    if (fiveYearsAgo) {
        metrics.revenue5YrCAGR = calculateCAGR(fiveYearsAgo.total_revenue, latest.total_revenue, 5);
        metrics.netIncome5YrCAGR = calculateCAGR(fiveYearsAgo.net_income, latest.net_income, 5);
    }

    if (incomeStatements.length >= 10) {
        metrics.revenue10YrCAGR = calculateCAGR(tenYearsAgo.total_revenue, latest.total_revenue, 9);
        metrics.netIncome10YrCAGR = calculateCAGR(tenYearsAgo.net_income, latest.net_income, 9);
    }

    // Gross Profit Ratios
    if (latest.total_revenue && latest.gross_profit) {
        metrics.lastYearGPR = (latest.gross_profit / latest.total_revenue) * 100;
    }

    // 5-year average GPR
    const last5 = incomeStatements.slice(-5);
    const gprValues = last5
        .filter(s => s.total_revenue && s.gross_profit)
        .map(s => (s.gross_profit! / s.total_revenue!) * 100);

    if (gprValues.length > 0) {
        metrics.avg5YrGPR = gprValues.reduce((a, b) => a + b, 0) / gprValues.length;
    }

    // 10-year average GPR
    const allGprValues = incomeStatements
        .filter(s => s.total_revenue && s.gross_profit)
        .map(s => (s.gross_profit! / s.total_revenue!) * 100);

    if (allGprValues.length > 0) {
        metrics.avg10YrGPR = allGprValues.reduce((a, b) => a + b, 0) / allGprValues.length;
    }

    // Cash flow metrics
    const latestCF = cashFlow[cashFlow.length - 1];
    if (latestCF) {
        const ocf = latestCF.operating_cashflow || 0;
        const capex = Math.abs(latestCF.capital_expenditures || 0);
        metrics.freeCashFlow = ocf - capex;

        const dividends = Math.abs(latestCF.dividend_payout || 0);
        if (dividends > 0 && metrics.freeCashFlow) {
            metrics.dividendCoverage = metrics.freeCashFlow / dividends;
        }

        if (latest.net_income && dividends > 0) {
            metrics.payoutRatio = (dividends / latest.net_income) * 100;
        }
    }

    return metrics;
}

// ==========================================
// Stock Screener
// ==========================================

export interface ScreenerFilters {
    sectors?: string[];
    minYield?: number;
    maxYield?: number;
    minMarketCap?: number;
    maxPE?: number;
    minDividendGrowth?: number;
}

export async function screenStocks(
    supabase: SupabaseClient,
    filters: ScreenerFilters,
    limit: number = 50
) {
    let query = supabase
        .from('alph_stock_metadata')
        .select('symbol, name, sector, dividend_yield, pe_ratio, market_capitalization, dividend_per_share')
        .not('dividend_yield', 'is', null)
        .gt('dividend_yield', 0);

    if (filters.sectors && filters.sectors.length > 0) {
        query = query.in('sector', filters.sectors);
    }

    if (filters.minYield !== undefined) {
        query = query.gte('dividend_yield', filters.minYield / 100);
    }

    if (filters.maxYield !== undefined) {
        query = query.lte('dividend_yield', filters.maxYield / 100);
    }

    if (filters.minMarketCap !== undefined) {
        query = query.gte('market_capitalization', filters.minMarketCap);
    }

    if (filters.maxPE !== undefined) {
        query = query.lte('pe_ratio', filters.maxPE);
    }

    const { data, error } = await query
        .order('dividend_yield', { ascending: false })
        .limit(limit);

    if (error) {
        console.error('Error screening stocks:', error);
        return [];
    }

    return data.map(d => ({
        ticker: d.symbol,
        name: d.name,
        sector: d.sector,
        dividend_yield: d.dividend_yield ? d.dividend_yield * 100 : 0,
        pe_ratio: d.pe_ratio,
        market_cap: d.market_capitalization,
        dividend_per_share: d.dividend_per_share,
    }));
}

// ==========================================
// Current Price
// ==========================================

export async function getCurrentPrice(
    supabase: SupabaseClient,
    ticker: string
): Promise<{ price: number; date: string } | null> {
    const { data, error } = await supabase
        .from('alpha_time_series_daily')
        .select('close, date')
        .eq('symbol', ticker.toUpperCase())
        .order('date', { ascending: false })
        .limit(1)
        .single();

    if (error) return null;

    return { price: data.close, date: data.date };
}