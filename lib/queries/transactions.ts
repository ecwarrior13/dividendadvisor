// lib/queries/transactions.ts
// Transaction queries matching YOUR existing transactions table

import { SupabaseClient } from '@supabase/supabase-js';
import type {
    Transaction,
    TransactionEnriched,
    CreateTransactionInput,
    TransactionType
} from '../types/database';

// ==========================================
// Get Transactions
// ==========================================

export async function getTransactionsByPosition(
    supabase: SupabaseClient,
    positionId: string
): Promise<Transaction[]> {
    const { data, error } = await supabase
        .from('transactions')
        .select('*')
        .eq('position_id', positionId)
        .order('ts', { ascending: false });

    if (error) throw error;
    return data as Transaction[];
}

export async function getTransactionsByPortfolio(
    supabase: SupabaseClient,
    portfolioId: string,
    limit: number = 50
): Promise<TransactionEnriched[]> {
    // Use view if available, otherwise manual join
    const { data: viewData, error: viewError } = await supabase
        .from('v_transactions_enriched')
        .select('*')
        .eq('portfolio_id', portfolioId)
        .order('ts', { ascending: false })
        .limit(limit);

    if (!viewError && viewData) {
        return viewData as TransactionEnriched[];
    }

    // Manual join fallback
    const { data: transactions, error } = await supabase
        .from('transactions')
        .select(`
      *,
      positions!inner (
        ticker,
        portfolio_id,
        portfolios!inner (
          name
        )
      )
    `)
        .eq('positions.portfolio_id', portfolioId)
        .order('ts', { ascending: false })
        .limit(limit);

    if (error) throw error;

    // Get company names
    const tickers = [...new Set(transactions?.map(t => t.positions.ticker) || [])];
    const { data: metadata } = await supabase
        .from('alph_stock_metadata')
        .select('symbol, name')
        .in('symbol', tickers);

    const nameMap = new Map(metadata?.map(m => [m.symbol, m.name]) || []);

    return (transactions || []).map(t => ({
        ...t,
        ticker: t.positions.ticker,
        portfolio_id: t.positions.portfolio_id,
        portfolio_name: t.positions.portfolios.name,
        company_name: nameMap.get(t.positions.ticker) || null,
        total_value: t.type === 'buy' || t.type === 'sell'
            ? (t.qty * t.price) + (t.fee || 0)
            : t.amount,
        // Remove nested objects
        positions: undefined,
    })) as TransactionEnriched[];
}

export async function getTransactionsByUser(
    supabase: SupabaseClient,
    userId: string,
    options?: {
        type?: TransactionType;
        startDate?: string;
        endDate?: string;
        limit?: number;
    }
): Promise<Transaction[]> {
    let query = supabase
        .from('transactions')
        .select('*')
        .eq('user_id', userId)
        .order('ts', { ascending: false });

    if (options?.type) {
        query = query.eq('type', options.type);
    }
    if (options?.startDate) {
        query = query.gte('ts', options.startDate);
    }
    if (options?.endDate) {
        query = query.lte('ts', options.endDate);
    }
    if (options?.limit) {
        query = query.limit(options.limit);
    }

    const { data, error } = await query;
    if (error) throw error;
    return data as Transaction[];
}

// ==========================================
// Create Transaction
// ==========================================

export async function createTransaction(
    supabase: SupabaseClient,
    input: CreateTransactionInput
): Promise<Transaction> {
    // Validate based on type
    if (input.type === 'buy' || input.type === 'sell') {
        if (!input.qty || !input.price) {
            throw new Error('qty and price are required for buy/sell transactions');
        }
    }
    if (input.type === 'dividend' || input.type === 'fee') {
        if (!input.amount) {
            throw new Error('amount is required for dividend/fee transactions');
        }
    }

    const { data, error } = await supabase
        .from('transactions')
        .insert({
            user_id: input.user_id,
            position_id: input.position_id,
            type: input.type,
            qty: input.type === 'buy' || input.type === 'sell' ? input.qty : null,
            price: input.type === 'buy' || input.type === 'sell' ? input.price : null,
            fee: input.fee || null,
            amount: input.type === 'dividend' || input.type === 'fee' ? input.amount : null,
            ts: input.ts || new Date().toISOString(),
            note: input.note || null,
            signal_id: input.signal_id || null,
        })
        .select()
        .single();

    if (error) throw error;
    return data as Transaction;
}

// ==========================================
// Record Buy Transaction (with position update)
// ==========================================

export async function recordBuy(
    supabase: SupabaseClient,
    input: {
        user_id: string;
        portfolio_id: string;
        ticker: string;
        qty: number;
        price: number;
        fee?: number;
        note?: string;
        signal_id?: string;
    }
): Promise<{ transaction: Transaction; position: { id: string; qty: number; avg_cost: number } }> {
    // Check if position exists
    const { data: existingPosition } = await supabase
        .from('positions')
        .select('id, qty, avg_cost')
        .eq('user_id', input.user_id)
        .eq('portfolio_id', input.portfolio_id)
        .eq('ticker', input.ticker.toUpperCase())
        .single();

    let position: { id: string; qty: number; avg_cost: number };

    if (existingPosition) {
        // Update existing position with new average cost
        const newQty = existingPosition.qty + input.qty;
        const totalCost = (existingPosition.qty * existingPosition.avg_cost) + (input.qty * input.price);
        const newAvgCost = totalCost / newQty;

        const { data: updatedPosition, error: updateError } = await supabase
            .from('positions')
            .update({ qty: newQty, avg_cost: newAvgCost })
            .eq('id', existingPosition.id)
            .select('id, qty, avg_cost')
            .single();

        if (updateError) throw updateError;
        position = updatedPosition;
    } else {
        // Create new position
        const { data: newPosition, error: createError } = await supabase
            .from('positions')
            .insert({
                user_id: input.user_id,
                portfolio_id: input.portfolio_id,
                ticker: input.ticker.toUpperCase(),
                qty: input.qty,
                avg_cost: input.price,
                opened_at: new Date().toISOString().split('T')[0],
            })
            .select('id, qty, avg_cost')
            .single();

        if (createError) throw createError;
        position = newPosition;
    }

    // Record transaction
    const transaction = await createTransaction(supabase, {
        user_id: input.user_id,
        position_id: position.id,
        type: 'buy',
        qty: input.qty,
        price: input.price,
        fee: input.fee,
        note: input.note,
        signal_id: input.signal_id,
    });

    return { transaction, position };
}

// ==========================================
// Record Sell Transaction (with position update)
// ==========================================

export async function recordSell(
    supabase: SupabaseClient,
    input: {
        user_id: string;
        position_id: string;
        qty: number;
        price: number;
        fee?: number;
        note?: string;
        signal_id?: string;
    }
): Promise<{ transaction: Transaction; position: { id: string; qty: number } | null }> {
    // Get current position
    const { data: position, error: posError } = await supabase
        .from('positions')
        .select('id, qty, avg_cost')
        .eq('id', input.position_id)
        .eq('user_id', input.user_id)
        .single();

    if (posError) throw posError;
    if (!position) throw new Error('Position not found');
    if (position.qty < input.qty) throw new Error('Insufficient shares');

    // Record transaction first
    const transaction = await createTransaction(supabase, {
        user_id: input.user_id,
        position_id: input.position_id,
        type: 'sell',
        qty: input.qty,
        price: input.price,
        fee: input.fee,
        note: input.note,
        signal_id: input.signal_id,
    });

    const newQty = position.qty - input.qty;

    if (newQty === 0) {
        // Delete position if fully sold
        await supabase.from('positions').delete().eq('id', input.position_id);
        return { transaction, position: null };
    } else {
        // Update position quantity
        const { data: updatedPosition, error: updateError } = await supabase
            .from('positions')
            .update({ qty: newQty })
            .eq('id', input.position_id)
            .select('id, qty')
            .single();

        if (updateError) throw updateError;
        return { transaction, position: updatedPosition };
    }
}

// ==========================================
// Record Dividend Received
// ==========================================

export async function recordDividend(
    supabase: SupabaseClient,
    input: {
        user_id: string;
        position_id: string;
        amount: number;
        note?: string;
        ts?: string;
    }
): Promise<Transaction> {
    return createTransaction(supabase, {
        user_id: input.user_id,
        position_id: input.position_id,
        type: 'dividend',
        amount: input.amount,
        note: input.note,
        ts: input.ts,
    });
}

// ==========================================
// Transaction Aggregations
// ==========================================

export interface TransactionSummary {
    totalDividends: number;
    totalBuys: number;
    totalSells: number;
    totalFees: number;
    transactionCount: number;
}

export async function getTransactionSummary(
    supabase: SupabaseClient,
    userId: string,
    portfolioId?: string,
    year?: number
): Promise<TransactionSummary> {
    let query = supabase
        .from('transactions')
        .select('type, qty, price, fee, amount')
        .eq('user_id', userId);

    if (year) {
        const startDate = `${year}-01-01`;
        const endDate = `${year}-12-31`;
        query = query.gte('ts', startDate).lte('ts', endDate);
    }

    // If portfolio specified, need to filter via positions
    if (portfolioId) {
        // Get positions for this portfolio
        const { data: positions } = await supabase
            .from('positions')
            .select('id')
            .eq('portfolio_id', portfolioId);

        const positionIds = positions?.map(p => p.id) || [];
        if (positionIds.length > 0) {
            query = query.in('position_id', positionIds);
        } else {
            return {
                totalDividends: 0,
                totalBuys: 0,
                totalSells: 0,
                totalFees: 0,
                transactionCount: 0,
            };
        }
    }

    const { data, error } = await query;
    if (error) throw error;

    const summary: TransactionSummary = {
        totalDividends: 0,
        totalBuys: 0,
        totalSells: 0,
        totalFees: 0,
        transactionCount: data?.length || 0,
    };

    data?.forEach(t => {
        switch (t.type) {
            case 'dividend':
                summary.totalDividends += t.amount || 0;
                break;
            case 'buy':
                summary.totalBuys += (t.qty || 0) * (t.price || 0);
                summary.totalFees += t.fee || 0;
                break;
            case 'sell':
                summary.totalSells += (t.qty || 0) * (t.price || 0);
                summary.totalFees += t.fee || 0;
                break;
            case 'fee':
                summary.totalFees += t.amount || 0;
                break;
        }
    });

    return summary;
}

// ==========================================
// Dividend Income by Month (from actual transactions)
// ==========================================

export async function getDividendIncomeByMonth(
    supabase: SupabaseClient,
    userId: string,
    portfolioId?: string,
    months: number = 12
): Promise<{ month: string; income: number }[]> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - months + 1);
    startDate.setDate(1);

    let query = supabase
        .from('transactions')
        .select('ts, amount')
        .eq('user_id', userId)
        .eq('type', 'dividend')
        .gte('ts', startDate.toISOString())
        .lte('ts', endDate.toISOString());

    if (portfolioId) {
        const { data: positions } = await supabase
            .from('positions')
            .select('id')
            .eq('portfolio_id', portfolioId);

        const positionIds = positions?.map(p => p.id) || [];
        if (positionIds.length > 0) {
            query = query.in('position_id', positionIds);
        }
    }

    const { data, error } = await query;
    if (error) throw error;

    // Aggregate by month
    const monthlyTotals = new Map<string, number>();

    data?.forEach(t => {
        const date = new Date(t.ts);
        const monthKey = date.toLocaleString('en-US', { month: 'short' });
        monthlyTotals.set(monthKey, (monthlyTotals.get(monthKey) || 0) + (t.amount || 0));
    });

    // Generate array for all months in range
    const result: { month: string; income: number }[] = [];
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