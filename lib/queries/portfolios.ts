// lib/queries/portfolios.ts
// Portfolio and Holdings data fetching

import { SupabaseClient } from '@supabase/supabase-js';
import type {
    Portfolio,
    HoldingEnriched,
    PortfolioSummary,
    UIPortfolio,
    UIHolding
} from '../types/database';

// ==========================================
// Portfolio Queries
// ==========================================

export async function getPortfolios(supabase: SupabaseClient, userId: string) {
    const { data, error } = await supabase
        .from('portfolios')
        .select('*')
        .eq('user_id', userId)
        .eq('status', 'active')
        .order('created_at', { ascending: true });

    if (error) throw error;
    return data as Portfolio[];
}

export async function getPortfolioById(supabase: SupabaseClient, portfolioId: string) {
    const { data, error } = await supabase
        .from('portfolios')
        .select('*')
        .eq('id', portfolioId)
        .single();

    if (error) throw error;
    return data as Portfolio;
}

export async function getPortfolioSummary(supabase: SupabaseClient, portfolioId: string) {
    const { data, error } = await supabase
        .from('v_portfolio_summary')
        .select('*')
        .eq('portfolio_id', portfolioId)
        .single();

    if (error) throw error;
    return data as PortfolioSummary;
}

// ==========================================
// Holdings Queries
// ==========================================

export async function getHoldingsEnriched(
    supabase: SupabaseClient,
    portfolioId: string
): Promise<HoldingEnriched[]> {
    // Option 1: Use the view if created
    const { data: viewData, error: viewError } = await supabase
        .from('v_holdings_enriched')
        .select('*')
        .eq('portfolio_id', portfolioId);

    if (!viewError && viewData) {
        return viewData as HoldingEnriched[];
    }

    // Option 2: Manual join query if view doesn't exist
    const { data: positions, error: posError } = await supabase
        .from('positions')
        .select('*')
        .eq('portfolio_id', portfolioId);

    if (posError) throw posError;
    if (!positions || positions.length === 0) return [];

    const tickers = positions.map(p => p.ticker);

    // Get metadata for all tickers
    const { data: metadata } = await supabase
        .from('alph_stock_metadata')
        .select('*')
        .in('symbol', tickers);

    // Get latest prices
    const { data: prices } = await supabase
        .from('alpha_time_series_daily')
        .select('symbol, close, date')
        .in('symbol', tickers)
        .order('date', { ascending: false });

    // Get dividend frequency from cache table (since it's not in alph_stock_metadata)
    const { data: freqData } = await supabase
        .from('dividend_frequency_cache')
        .select('symbol, frequency')
        .in('symbol', tickers);

    // Build lookup maps
    const metadataMap = new Map(metadata?.map(m => [m.symbol, m]) || []);
    const freqMap = new Map(freqData?.map(f => [f.symbol, f.frequency]) || []);
    const priceMap = new Map<string, { close: number; date: string }>();

    // Only keep latest price per symbol
    prices?.forEach(p => {
        if (!priceMap.has(p.symbol)) {
            priceMap.set(p.symbol, { close: p.close, date: p.date });
        }
    });

    // Enrich positions
    return positions.map(pos => {
        const meta = metadataMap.get(pos.ticker);
        const price = priceMap.get(pos.ticker);
        const frequency = freqMap.get(pos.ticker) || 'Quarterly';
        const currentPrice = price?.close || 0;
        const costBasis = pos.qty * pos.avg_cost;
        const currentValue = pos.qty * currentPrice;
        const dividendPerShare = meta?.dividend_per_share || 0;

        return {
            position_id: pos.id,
            user_id: pos.user_id,
            portfolio_id: pos.portfolio_id,
            ticker: pos.ticker,
            qty: pos.qty,
            avg_cost: pos.avg_cost,
            opened_at: pos.opened_at,
            notes: pos.notes,
            name: meta?.name || pos.ticker,
            sector: meta?.sector || 'Unknown',
            industry: meta?.industry || null,
            dividend_per_share: dividendPerShare,
            dividend_yield: meta?.dividend_yield || 0,
            pe_ratio: meta?.pe_ratio || null,
            market_capitalization: meta?.market_capitalization || null,
            ex_dividend_date: meta?.ex_dividend_date || null,
            dividend_frequency: frequency,
            current_price: currentPrice,
            price_date: price?.date || null,
            cost_basis: costBasis,
            current_value: currentValue,
            unrealized_gain: currentValue - costBasis,
            unrealized_gain_pct: costBasis > 0 ? ((currentValue - costBasis) / costBasis) * 100 : 0,
            annual_income: pos.qty * dividendPerShare,
            yield_on_current: currentPrice > 0 ? (dividendPerShare / currentPrice) * 100 : 0,
            yield_on_cost: pos.avg_cost > 0 ? (dividendPerShare / pos.avg_cost) * 100 : 0,
        } as HoldingEnriched;
    });
}

// ==========================================
// Transform to UI Format
// ==========================================

export function transformToUIHolding(holding: HoldingEnriched): UIHolding {
    return {
        symbol: holding.ticker,
        name: holding.name || holding.ticker,
        shares: holding.qty,
        avgCost: holding.avg_cost,
        currentPrice: holding.current_price || 0,
        dividend: holding.dividend_per_share || 0,
        yield: holding.dividend_yield || 0,
        annualIncome: holding.annual_income,
        nextPayout: formatNextPayout(holding.ex_dividend_date),
        frequency: holding.dividend_frequency || 'Quarterly',
        sector: holding.sector || 'Unknown',
    };
}

function formatNextPayout(exDivDate: string | null): string {
    if (!exDivDate) return 'N/A';

    const date = new Date(exDivDate);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ==========================================
// Portfolio CRUD Operations
// ==========================================

export async function createPortfolio(
    supabase: SupabaseClient,
    data: {
        user_id: string;
        code: string;
        name: string;
        goal_text?: string;
        initial_capital?: number;
        monthly_contribution?: number;
        risk_tolerance?: string;
    }
) {
    const { data: portfolio, error } = await supabase
        .from('portfolios')
        .insert({
            user_id: data.user_id,
            code: data.code,
            name: data.name,
            goal_text: data.goal_text || null,
            initial_capital: data.initial_capital || 10000,
            current_cash: data.initial_capital || 10000,
            monthly_contribution: data.monthly_contribution || 0,
            risk_tolerance: data.risk_tolerance || 'moderate',
        })
        .select()
        .single();

    if (error) throw error;
    return portfolio;
}

export async function updatePortfolio(
    supabase: SupabaseClient,
    portfolioId: string,
    updates: Partial<Portfolio>
) {
    const { data, error } = await supabase
        .from('portfolios')
        .update(updates)
        .eq('id', portfolioId)
        .select()
        .single();

    if (error) throw error;
    return data;
}

// ==========================================
// Position CRUD Operations
// ==========================================

export async function addPosition(
    supabase: SupabaseClient,
    data: {
        user_id: string;
        portfolio_id: string;
        ticker: string;
        qty: number;
        avg_cost: number;
        notes?: string;
    }
) {
    const { data: position, error } = await supabase
        .from('positions')
        .insert({
            user_id: data.user_id,
            portfolio_id: data.portfolio_id,
            ticker: data.ticker.toUpperCase(),
            qty: data.qty,
            avg_cost: data.avg_cost,
            opened_at: new Date().toISOString().split('T')[0],
            notes: data.notes || null,
        })
        .select()
        .single();

    if (error) throw error;
    return position;
}

export async function updatePosition(
    supabase: SupabaseClient,
    positionId: string,
    updates: { qty?: number; avg_cost?: number; notes?: string }
) {
    const { data, error } = await supabase
        .from('positions')
        .update(updates)
        .eq('id', positionId)
        .select()
        .single();

    if (error) throw error;
    return data;
}

export async function deletePosition(
    supabase: SupabaseClient,
    positionId: string
) {
    const { error } = await supabase
        .from('positions')
        .delete()
        .eq('id', positionId);

    if (error) throw error;
}