// lib/queries/dividends.ts
// Dividend data fetching for calendar and income tracking

import { SupabaseClient } from '@supabase/supabase-js';
import type { DividendRecord, UpcomingDividend } from '../types/database';

// ==========================================
// Upcoming Dividends
// ==========================================

export async function getUpcomingDividends(
    supabase: SupabaseClient,
    portfolioId: string
): Promise<UpcomingDividend[]> {
    // Try the view first
    const { data: viewData, error: viewError } = await supabase
        .from('v_upcoming_dividends')
        .select('*')
        .eq('portfolio_id', portfolioId)
        .gte('payment_date', new Date().toISOString().split('T')[0])
        .order('payment_date', { ascending: true })
        .limit(10);

    if (!viewError && viewData) {
        return viewData as UpcomingDividend[];
    }

    // Manual query fallback
    const { data: positions } = await supabase
        .from('positions')
        .select('ticker, qty')
        .eq('portfolio_id', portfolioId);

    if (!positions || positions.length === 0) return [];

    const tickers = positions.map(p => p.ticker);
    const today = new Date().toISOString().split('T')[0];

    const { data: dividends, error } = await supabase
        .from('alpha_dividends')
        .select('*')
        .in('symbol', tickers)
        .gte('payment_date', today)
        .order('payment_date', { ascending: true })
        .limit(20);

    if (error || !dividends) return [];

    // Get company names
    const { data: metadata } = await supabase
        .from('alph_stock_metadata')
        .select('symbol, name')
        .in('symbol', tickers);

    const nameMap = new Map(metadata?.map(m => [m.symbol, m.name]) || []);
    const qtyMap = new Map(positions.map(p => [p.ticker, p.qty]));

    return dividends.map(d => ({
        user_id: '', // Will be filled from context
        portfolio_id: portfolioId,
        portfolio_name: '',
        ticker: d.symbol,
        company_name: nameMap.get(d.symbol) || d.symbol,
        shares: qtyMap.get(d.symbol) || 0,
        ex_dividend_date: d.ex_dividend_date,
        payment_date: d.payment_date,
        dividend_per_share: d.amount,
        expected_income: (qtyMap.get(d.symbol) || 0) * d.amount,
    }));
}

// ==========================================
// Calendar Events (for a specific month)
// ==========================================

export interface DividendCalendarEvent {
    date: number; // Day of month
    symbol: string;
    amount: number;
    type: 'payment' | 'ex-dividend';
}

export async function getDividendEventsForMonth(
    supabase: SupabaseClient,
    portfolioId: string,
    year: number,
    month: number // 0-indexed
): Promise<DividendCalendarEvent[]> {
    // Get positions
    const { data: positions } = await supabase
        .from('positions')
        .select('ticker, qty')
        .eq('portfolio_id', portfolioId);

    if (!positions || positions.length === 0) return [];

    const tickers = positions.map(p => p.ticker);
    const qtyMap = new Map(positions.map(p => [p.ticker, p.qty]));

    // Date range for the month
    const startDate = new Date(year, month, 1).toISOString().split('T')[0];
    const endDate = new Date(year, month + 1, 0).toISOString().split('T')[0];

    // Get dividends where either payment_date or ex_dividend_date falls in this month
    const { data: dividends, error } = await supabase
        .from('alpha_dividends')
        .select('*')
        .in('symbol', tickers)
        .or(`payment_date.gte.${startDate},ex_dividend_date.gte.${startDate}`)
        .or(`payment_date.lte.${endDate},ex_dividend_date.lte.${endDate}`);

    if (error || !dividends) return [];

    const events: DividendCalendarEvent[] = [];

    dividends.forEach(d => {
        const qty = qtyMap.get(d.symbol) || 0;

        // Payment date event
        if (d.payment_date) {
            const paymentDate = new Date(d.payment_date);
            if (paymentDate.getFullYear() === year && paymentDate.getMonth() === month) {
                events.push({
                    date: paymentDate.getDate(),
                    symbol: d.symbol,
                    amount: qty * d.amount,
                    type: 'payment',
                });
            }
        }

        // Ex-dividend date event
        if (d.ex_dividend_date) {
            const exDate = new Date(d.ex_dividend_date);
            if (exDate.getFullYear() === year && exDate.getMonth() === month) {
                events.push({
                    date: exDate.getDate(),
                    symbol: d.symbol,
                    amount: qty * d.amount,
                    type: 'ex-dividend',
                });
            }
        }
    });

    return events;
}

// ==========================================
// Monthly Income History
// ==========================================

export interface MonthlyIncomeData {
    month: string;
    income: number;
}

export async function getMonthlyIncomeHistory(
    supabase: SupabaseClient,
    portfolioId: string,
    months: number = 12
): Promise<MonthlyIncomeData[]> {
    // Get positions
    const { data: positions } = await supabase
        .from('positions')
        .select('ticker, qty, opened_at')
        .eq('portfolio_id', portfolioId);

    if (!positions || positions.length === 0) {
        return generateEmptyMonths(months);
    }

    const tickers = positions.map(p => p.ticker);

    // Get date range
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months + 1);
    startDate.setDate(1);

    // Get all payment dates in range
    const { data: dividends } = await supabase
        .from('alpha_dividends')
        .select('symbol, payment_date, amount')
        .in('symbol', tickers)
        .gte('payment_date', startDate.toISOString().split('T')[0])
        .lte('payment_date', endDate.toISOString().split('T')[0])
        .order('payment_date', { ascending: true });

    // Build position quantity map (simplified - assumes current qty for all history)
    const qtyMap = new Map(positions.map(p => [p.ticker, p.qty]));

    // Aggregate by month
    const monthlyTotals = new Map<string, number>();

    dividends?.forEach(d => {
        if (!d.payment_date) return;

        const date = new Date(d.payment_date);
        const monthKey = date.toLocaleString('en-US', { month: 'short' });
        const qty = qtyMap.get(d.symbol) || 0;
        const income = qty * d.amount;

        monthlyTotals.set(monthKey, (monthlyTotals.get(monthKey) || 0) + income);
    });

    // Generate array for last N months
    const result: MonthlyIncomeData[] = [];
    const currentDate = new Date(startDate);

    while (currentDate <= endDate) {
        const monthKey = currentDate.toLocaleString('en-US', { month: 'short' });
        result.push({
            month: monthKey,
            income: Math.round((monthlyTotals.get(monthKey) || 0) * 100) / 100,
        });
        currentDate.setMonth(currentDate.getMonth() + 1);
    }

    return result;
}

function generateEmptyMonths(count: number): MonthlyIncomeData[] {
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const result: MonthlyIncomeData[] = [];

    for (let i = count - 1; i >= 0; i--) {
        const date = new Date(now);
        date.setMonth(date.getMonth() - i);
        result.push({
            month: months[date.getMonth()],
            income: 0,
        });
    }

    return result;
}

// ==========================================
// Dividend History for a Ticker
// ==========================================

export async function getDividendHistory(
    supabase: SupabaseClient,
    ticker: string,
    years: number = 10
): Promise<DividendRecord[]> {
    const startDate = new Date();
    startDate.setFullYear(startDate.getFullYear() - years);

    const { data, error } = await supabase
        .from('alpha_dividends')
        .select('*')
        .eq('symbol', ticker.toUpperCase())
        .gte('ex_dividend_date', startDate.toISOString().split('T')[0])
        .order('ex_dividend_date', { ascending: false });

    if (error) throw error;
    return data as DividendRecord[];
}

// ==========================================
// Dividend Growth Calculation
// ==========================================

export async function calculateDividendGrowth(
    supabase: SupabaseClient,
    ticker: string
): Promise<{
    oneYear: number | null;
    threeYear: number | null;
    fiveYear: number | null;
    tenYear: number | null;
}> {
    const history = await getDividendHistory(supabase, ticker, 10);

    if (history.length < 2) {
        return { oneYear: null, threeYear: null, fiveYear: null, tenYear: null };
    }

    // Calculate annual totals
    const annualTotals = new Map<number, number>();

    history.forEach(d => {
        const year = new Date(d.ex_dividend_date).getFullYear();
        annualTotals.set(year, (annualTotals.get(year) || 0) + d.amount);
    });

    const years = Array.from(annualTotals.keys()).sort((a, b) => b - a);
    const currentYear = years[0];
    const currentAmount = annualTotals.get(currentYear) || 0;

    const calcCAGR = (startYear: number): number | null => {
        const startAmount = annualTotals.get(startYear);
        if (!startAmount || startAmount === 0) return null;

        const yearsDiff = currentYear - startYear;
        if (yearsDiff <= 0) return null;

        return (Math.pow(currentAmount / startAmount, 1 / yearsDiff) - 1) * 100;
    };

    return {
        oneYear: calcCAGR(currentYear - 1),
        threeYear: calcCAGR(currentYear - 3),
        fiveYear: calcCAGR(currentYear - 5),
        tenYear: calcCAGR(currentYear - 10),
    };
}