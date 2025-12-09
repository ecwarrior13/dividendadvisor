// lib/hooks/useCongressData.ts
// Hook for fetching Congress members and their stock transactions

'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/utils/supabase/client';
import {
    type CongressMember,
    type CongressMemberStock,
    type PoliticianListItem,
    type PoliticianPortfolio,
    type PoliticianHolding,
    type PoliticianTransaction,
    type PoliticianSectorAllocation,
    type PoliticianStats,
    type TransactionType,
    getPartyFullName,
    formatAmountRange,
    SECTOR_COLORS,
} from '@/lib/types/congress';

// ==========================================
// Congress Members List Hook
// ==========================================

export function useCongressMembers() {
    const [members, setMembers] = useState<PoliticianListItem[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const fetchMembers = async () => {
            try {
                setLoading(true);
                const supabase = createClient();

                const { data, error: fetchError } = await supabase
                    .from('congress_members')
                    .select('id, first_name, last_name, display_name, party, chamber, state')
                    .order('last_name', { ascending: true });

                if (fetchError) throw fetchError;

                const formattedMembers: PoliticianListItem[] = (data || []).map((m) => ({
                    id: m.id,
                    name: m.display_name || `${m.first_name} ${m.last_name}`,
                    party: getPartyFullName(m.party),
                    chamber: m.chamber === 'senate' ? 'Senate' : 'House',
                    state: m.state,
                }));

                setMembers(formattedMembers);
            } catch (err) {
                console.error('Error fetching congress members:', err);
                setError(err instanceof Error ? err.message : 'Failed to fetch members');
            } finally {
                setLoading(false);
            }
        };

        fetchMembers();
    }, []);

    return { members, loading, error };
}

// ==========================================
// Single Politician Data Hook
// ==========================================

export function usePoliticianData(memberId: string | null) {
    const [data, setData] = useState<PoliticianPortfolio | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fetchData = useCallback(async () => {
        if (!memberId) {
            setData(null);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const supabase = createClient();

            // Fetch member info
            const { data: member, error: memberError } = await supabase
                .from('congress_members')
                .select('*')
                .eq('id', memberId)
                .single();

            if (memberError) throw memberError;

            // Fetch all stock transactions for this member
            const { data: transactions, error: txError } = await supabase
                .from('congress_member_stocks')
                .select('*')
                .eq('member_id', memberId)
                .order('transaction_date', { ascending: false });

            if (txError) throw txError;

            // Try to get current prices from alpha_time_series_daily
            const tickers = [...new Set((transactions || []).map(t => t.ticker))];
            const priceMap = new Map<string, number>();

            if (tickers.length > 0) {
                const { data: prices } = await supabase
                    .from('alpha_time_series_daily')
                    .select('symbol, close')
                    .in('symbol', tickers)
                    .order('date', { ascending: false });

                // Get most recent price for each symbol
                if (prices) {
                    const seenSymbols = new Set<string>();
                    for (const p of prices) {
                        if (!seenSymbols.has(p.symbol)) {
                            priceMap.set(p.symbol, p.close);
                            seenSymbols.add(p.symbol);
                        }
                    }
                }
            }

            // Try to get sector info from metadata
            const sectorMap = new Map<string, string>();
            if (tickers.length > 0) {
                const { data: metadata } = await supabase
                    .from('alph_stock_metadata')
                    .select('symbol, sector')
                    .in('symbol', tickers);

                if (metadata) {
                    metadata.forEach(m => {
                        if (m.sector) sectorMap.set(m.symbol, m.sector);
                    });
                }
            }

            // Transform data
            const portfolio = transformToPortfolio(
                member,
                transactions || [],
                priceMap,
                sectorMap
            );

            setData(portfolio);
        } catch (err) {
            console.error('Error fetching politician data:', err);
            setError(err instanceof Error ? err.message : 'Failed to fetch data');
        } finally {
            setLoading(false);
        }
    }, [memberId]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    return { data, loading, error, refetch: fetchData };
}

// ==========================================
// Data Transformation
// ==========================================

function transformToPortfolio(
    member: CongressMember,
    transactions: CongressMemberStock[],
    priceMap: Map<string, number>,
    sectorMap: Map<string, string>
): PoliticianPortfolio {

    // Calculate holdings from transactions
    // Group by ticker and calculate net position
    const holdingsMap = new Map<string, {
        ticker: string;
        companyName: string;
        buyAmount: number;
        sellAmount: number;
        lastTransaction: CongressMemberStock;
        transactionCount: number;
    }>();

    for (const tx of transactions) {
        const existing = holdingsMap.get(tx.ticker);
        const amount = tx.amount_estimated || ((tx.amount_min || 0) + (tx.amount_max || 0)) / 2;

        if (existing) {
            if (tx.transaction_type === 'BUY') {
                existing.buyAmount += amount;
            } else if (tx.transaction_type === 'SELL') {
                existing.sellAmount += amount;
            }
            existing.transactionCount++;
            // Update last transaction if more recent
            if (new Date(tx.transaction_date) > new Date(existing.lastTransaction.transaction_date)) {
                existing.lastTransaction = tx;
            }
        } else {
            holdingsMap.set(tx.ticker, {
                ticker: tx.ticker,
                companyName: tx.company_name || tx.ticker,
                buyAmount: tx.transaction_type === 'BUY' ? amount : 0,
                sellAmount: tx.transaction_type === 'SELL' ? amount : 0,
                lastTransaction: tx,
                transactionCount: 1,
            });
        }
    }

    // Convert to holdings array (only include net positive positions)
    const holdings: PoliticianHolding[] = [];
    let totalValue = 0;
    let totalGainLoss = 0;

    holdingsMap.forEach((h) => {
        const netAmount = h.buyAmount - h.sellAmount;
        if (netAmount <= 0) return; // Skip if sold out

        const currentPrice = priceMap.get(h.ticker) || h.lastTransaction.price || 100; // Default placeholder
        const purchasePrice = h.lastTransaction.price || currentPrice * 0.9; // Estimate if no price
        const estimatedShares = Math.round(netAmount / purchasePrice);
        const value = estimatedShares * currentPrice;
        const gainLoss = value - netAmount;
        const gainLossPercent = netAmount > 0 ? (gainLoss / netAmount) * 100 : 0;

        totalValue += value;
        totalGainLoss += gainLoss;

        holdings.push({
            symbol: h.ticker,
            name: h.companyName,
            shares: estimatedShares,
            purchasePrice,
            currentPrice,
            value,
            gainLoss,
            gainLossPercent,
            sector: sectorMap.get(h.ticker) || 'Unknown',
            lastTransaction: h.lastTransaction.transaction_date,
            transactionType: h.lastTransaction.transaction_type,
        });
    });

    // Sort holdings by value
    holdings.sort((a, b) => b.value - a.value);

    // Calculate sector allocation
    const sectorTotals = new Map<string, number>();
    holdings.forEach(h => {
        sectorTotals.set(h.sector, (sectorTotals.get(h.sector) || 0) + h.value);
    });

    const sectorData: PoliticianSectorAllocation[] = Array.from(sectorTotals.entries())
        .map(([name, value], index) => ({
            name,
            value: totalValue > 0 ? Math.round((value / totalValue) * 100) : 0,
            color: SECTOR_COLORS[index % SECTOR_COLORS.length],
        }))
        .sort((a, b) => b.value - a.value);

    // Format recent transactions
    const recentTransactions: PoliticianTransaction[] = transactions
        .slice(0, 20)
        .map(tx => ({
            id: tx.id,
            date: tx.transaction_date,
            disclosureDate: tx.disclosure_date,
            symbol: tx.ticker,
            name: tx.company_name || tx.ticker,
            type: tx.transaction_type,
            amount: formatAmountRange(tx.amount_min, tx.amount_max),
            amountEstimated: tx.amount_estimated,
            reportingGap: tx.reportingGap,
        }));

    // Calculate stats
    const avgReportingGap = transactions.length > 0
        ? transactions.reduce((sum, tx) => sum + (tx.reportingGap || 0), 0) / transactions.length
        : null;

    const lastTxDate = transactions.length > 0 ? transactions[0].transaction_date : 'N/A';
    const gainLossPercent = totalValue > 0 ? (totalGainLoss / (totalValue - totalGainLoss)) * 100 : 0;

    const stats: PoliticianStats = {
        totalValue: `$${totalValue.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
        totalGainLoss: `${totalGainLoss >= 0 ? '+' : ''}$${totalGainLoss.toLocaleString(undefined, { maximumFractionDigits: 0 })}`,
        gainLossPercent: `${gainLossPercent >= 0 ? '+' : ''}${gainLossPercent.toFixed(1)}%`,
        numberOfHoldings: holdings.length,
        lastTransactionDate: lastTxDate,
        totalTransactions: transactions.length,
        avgReportingGap: avgReportingGap ? Math.round(avgReportingGap) : null,
    };

    return {
        id: member.id,
        name: member.display_name || `${member.first_name} ${member.last_name}`,
        firstName: member.first_name,
        lastName: member.last_name,
        party: member.party,
        partyFull: getPartyFullName(member.party),
        chamber: member.chamber === 'senate' ? 'Senate' : 'House of Representatives',
        state: member.state,
        termStart: member.term_start,
        termEnd: member.term_end,
        holdings,
        recentTransactions,
        sectorData,
        stats,
    };
}

// ==========================================
// Search Congress Members
// ==========================================

export function useSearchCongressMembers() {
    const [loading, setLoading] = useState(false);

    const search = useCallback(async (query: string): Promise<PoliticianListItem[]> => {
        if (!query || query.length < 2) return [];

        setLoading(true);
        try {
            const supabase = createClient();

            const { data, error } = await supabase
                .from('congress_members')
                .select('id, first_name, last_name, display_name, party, chamber, state')
                .or(`first_name.ilike.%${query}%,last_name.ilike.%${query}%,display_name.ilike.%${query}%`)
                .order('last_name')
                .limit(20);

            if (error) throw error;

            return (data || []).map((m) => ({
                id: m.id,
                name: m.display_name || `${m.first_name} ${m.last_name}`,
                party: getPartyFullName(m.party),
                chamber: m.chamber === 'senate' ? 'Senate' : 'House',
                state: m.state,
            }));
        } catch (err) {
            console.error('Search error:', err);
            return [];
        } finally {
            setLoading(false);
        }
    }, []);

    return { search, loading };
}

// ==========================================
// Get Transactions by Ticker (for research)
// ==========================================

export function useTickerTransactions(ticker: string | null) {
    const [transactions, setTransactions] = useState<(CongressMemberStock & { member: CongressMember })[]>([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        if (!ticker) {
            setTransactions([]);
            return;
        }

        const fetchTransactions = async () => {
            setLoading(true);
            try {
                const supabase = createClient();

                const { data, error: fetchError } = await supabase
                    .from('congress_member_stocks')
                    .select(`
            *,
            member:congress_members(*)
          `)
                    .eq('ticker', ticker.toUpperCase())
                    .order('transaction_date', { ascending: false })
                    .limit(100);

                if (fetchError) throw fetchError;

                setTransactions(data || []);
            } catch (err) {
                console.error('Error fetching ticker transactions:', err);
                setError(err instanceof Error ? err.message : 'Failed to fetch');
            } finally {
                setLoading(false);
            }
        };

        fetchTransactions();
    }, [ticker]);

    return { transactions, loading, error };
}