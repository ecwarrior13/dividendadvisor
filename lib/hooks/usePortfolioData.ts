// lib/hooks/usePortfolioData.ts
// Main hook that fetches and transforms all portfolio data for the dashboard

'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/utils/supabase/client';
import {
    getPortfolios,
    getHoldingsEnriched,
    transformToUIHolding
} from '../queries/portfolios';
import {
    getDividendEventsForMonth,
    getMonthlyIncomeHistory,
    getUpcomingDividends,
} from '../queries/dividends';
import type {
    Portfolio,
    HoldingEnriched,
    UIPortfolio
} from '../types/database';

// Sector colors for pie chart
const SECTOR_COLORS: Record<string, string> = {
    'Technology': '#e05090',
    'Healthcare': '#60b0c0',
    'Financials': '#f0c060',
    'Energy': '#d07090',
    'Consumer': '#80c0b0',
    'Real Estate': '#a070d0',
    'Utilities': '#70a0d0',
    'Industrials': '#d0a070',
    'Materials': '#90c070',
    'Telecom': '#c090d0',
    'Unknown': '#808080',
};

function getSectorColor(sector: string): string {
    return SECTOR_COLORS[sector] || SECTOR_COLORS['Unknown'];
}

// ==========================================
// Hook: usePortfolioList
// ==========================================

export function usePortfolioList(userId: string | null) {
    const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    useEffect(() => {
        if (!userId) {
            setLoading(false);
            return;
        }

        const fetchPortfolios = async () => {
            try {
                setLoading(true);
                const supabase = createClient();
                const data = await getPortfolios(supabase, userId);
                setPortfolios(data);
            } catch (err) {
                setError(err as Error);
            } finally {
                setLoading(false);
            }
        };

        fetchPortfolios();
    }, [userId]);

    return { portfolios, loading, error };
}

// ==========================================
// Hook: usePortfolioData
// Full portfolio data matching UIPortfolio shape
// ==========================================

export function usePortfolioData(portfolioId: string | null) {
    const [data, setData] = useState<UIPortfolio | null>(null);
    const [holdings, setHoldings] = useState<HoldingEnriched[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<Error | null>(null);

    const fetchData = useCallback(async () => {
        if (!portfolioId) {
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const supabase = createClient();

            // Fetch holdings
            const holdingsData = await getHoldingsEnriched(supabase, portfolioId);
            setHoldings(holdingsData);

            // Get portfolio info
            const { data: portfolioInfo } = await supabase
                .from('portfolios')
                .select('*')
                .eq('id', portfolioId)
                .single();

            // Transform holdings to UI format
            const uiHoldings = holdingsData.map(transformToUIHolding);

            // Calculate sector allocation
            const sectorTotals = new Map<string, number>();
            let totalValue = 0;

            holdingsData.forEach(h => {
                const value = h.current_value;
                totalValue += value;
                const sector = h.sector || 'Unknown';
                sectorTotals.set(sector, (sectorTotals.get(sector) || 0) + value);
            });

            const sectorData = Array.from(sectorTotals.entries()).map(([name, value]) => ({
                name,
                value: totalValue > 0 ? Math.round((value / totalValue) * 100) : 0,
                color: getSectorColor(name),
            }));

            // Get monthly income history
            const incomeData = await getMonthlyIncomeHistory(supabase, portfolioId, 12);

            // Get current month's dividend events
            const now = new Date();
            const dividendEvents = await getDividendEventsForMonth(
                supabase,
                portfolioId,
                now.getFullYear(),
                now.getMonth()
            );

            // Get upcoming payouts
            const upcomingData = await getUpcomingDividends(supabase, portfolioId);
            const upcomingPayouts = upcomingData.slice(0, 5).map(d => ({
                symbol: d.ticker,
                name: d.company_name || d.ticker,
                amount: d.expected_income,
                date: d.payment_date ? formatDate(d.payment_date) : 'TBD',
                shares: d.shares,
            }));

            // Calculate monthly totals for year overview
            const monthlyTotals = incomeData.map(m => ({
                month: m.month,
                amount: Math.round(m.income),
            }));

            // Calculate stats
            const annualIncome = holdingsData.reduce((sum, h) => sum + h.annual_income, 0);
            const stocksValue = totalValue;
            const cashBalance = portfolioInfo?.current_cash || 0;
            const portfolioValue = stocksValue + cashBalance;
            const avgYield = stocksValue > 0 ? (annualIncome / stocksValue) * 100 : 0;

            const nextPayout = upcomingPayouts[0];

            const uiPortfolio: UIPortfolio = {
                id: portfolioId,
                name: portfolioInfo?.name || 'Portfolio',
                holdings: uiHoldings,
                incomeData,
                sectorData,
                dividendEvents,
                upcomingPayouts,
                monthlyTotals,
                stats: {
                    annualIncome: formatCurrency(annualIncome),
                    portfolioValue: formatCurrency(portfolioValue),
                    stocksValue: formatCurrency(stocksValue),
                    cashBalance: formatCurrency(cashBalance),
                    avgYield: `${avgYield.toFixed(2)}%`,
                    nextPayoutAmount: nextPayout ? formatCurrency(nextPayout.amount) : '$0',
                    nextPayoutDate: nextPayout?.date || 'N/A',
                },
            };

            setData(uiPortfolio);
        } catch (err) {
            setError(err as Error);
            console.error('Error fetching portfolio data:', err);
        } finally {
            setLoading(false);
        }
    }, [portfolioId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    const refetch = useCallback(() => {
        fetchData();
    }, [fetchData]);

    return { data, holdings, loading, error, refetch };
}

// ==========================================
// Hook: useDividendCalendar
// For calendar view with specific month
// ==========================================

export function useDividendCalendar(
    portfolioId: string | null,
    year: number,
    month: number
) {
    const [events, setEvents] = useState<{
        date: number;
        symbol: string;
        amount: number;
        type: 'payment' | 'ex-dividend';
    }[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (!portfolioId) {
            setLoading(false);
            return;
        }

        const fetchEvents = async () => {
            try {
                setLoading(true);
                const supabase = createClient();
                const data = await getDividendEventsForMonth(supabase, portfolioId, year, month);
                setEvents(data);
            } catch (err) {
                console.error('Error fetching calendar events:', err);
            } finally {
                setLoading(false);
            }
        };

        fetchEvents();
    }, [portfolioId, year, month]);

    return { events, loading };
}

// ==========================================
// Helper Functions
// ==========================================

function formatCurrency(value: number): string {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'USD',
        minimumFractionDigits: 0,
        maximumFractionDigits: 0,
    }).format(value);
}

function formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

// ==========================================
// Export types for consumers
// ==========================================

export type { UIPortfolio, HoldingEnriched };