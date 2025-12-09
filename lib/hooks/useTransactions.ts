// lib/hooks/useTransactions.ts
// Hook for managing portfolio transactions (buy, sell, dividend, DRIP)
// Updated to match ACTUAL database schema

'use client';

import { useState, useCallback } from 'react';
import { createClient } from '@/utils/supabase/client';

// ==========================================
// Types - Match actual database schema
// ==========================================

export type TransactionType = 'buy' | 'sell' | 'dividend' | 'drip';

export interface TransactionInput {
    portfolioId: string;
    positionId?: string;
    ticker: string;
    type: TransactionType;
    qty: number;
    price: number;
    amount?: number; // For dividends
    transactionDate: string;
    note?: string;
}

// Matches actual positions table
export interface Position {
    id: string;
    user_id: string;
    portfolio_id: string;
    ticker: string;
    qty: number;
    avg_cost: number;
    opened_at: string | null;
    notes: string | null;
    created_at: string;
    updated_at: string;
}

// Matches actual transactions table
export interface Transaction {
    id: string;
    user_id: string;
    position_id: string;
    type: string;
    qty: number | null;
    price: number | null;
    fee: number | null;
    amount: number | null;
    ts: string;
    note: string | null;
    signal_id: string | null;
    created_at: string;
}

// ==========================================
// Main Hook
// ==========================================

export function useTransactions(portfolioId: string | null) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    // Get existing positions for the portfolio
    const getPositions = useCallback(async (): Promise<Position[]> => {
        if (!portfolioId) return [];

        const supabase = createClient();
        const { data, error } = await supabase
            .from('positions')
            .select('*')
            .eq('portfolio_id', portfolioId)
            .order('ticker');

        if (error) throw error;
        return data || [];
    }, [portfolioId]);

    // Add a new transaction
    const addTransaction = useCallback(async (input: TransactionInput): Promise<{ success: boolean; error?: string }> => {
        if (!portfolioId) {
            return { success: false, error: 'No portfolio selected' };
        }

        setLoading(true);
        setError(null);

        try {
            const supabase = createClient();
            const upperTicker = input.ticker.toUpperCase().trim();

            // Get current user
            const { data: { user }, error: userError } = await supabase.auth.getUser();
            if (userError || !user) {
                throw new Error('User not authenticated');
            }

            // Check if position exists
            const { data: existingPosition } = await supabase
                .from('positions')
                .select('*')
                .eq('portfolio_id', portfolioId)
                .eq('ticker', upperTicker)
                .single();

            let positionId = existingPosition?.id;
            let currentQty = existingPosition?.qty || 0;
            let currentAvgCost = existingPosition?.avg_cost || 0;

            // Handle different transaction types
            switch (input.type) {
                case 'buy':
                case 'drip': {
                    // Calculate new average cost
                    const totalCurrentValue = currentQty * currentAvgCost;
                    const newPurchaseValue = input.qty * input.price;
                    const newTotalQty = currentQty + input.qty;
                    const newAvgCost = newTotalQty > 0
                        ? (totalCurrentValue + newPurchaseValue) / newTotalQty
                        : input.price;

                    if (existingPosition) {
                        // Update existing position
                        const { error: updateError } = await supabase
                            .from('positions')
                            .update({
                                qty: newTotalQty,
                                avg_cost: newAvgCost,
                                updated_at: new Date().toISOString(),
                            })
                            .eq('id', existingPosition.id);

                        if (updateError) {
                            console.error('Position update error:', updateError);
                            throw updateError;
                        }
                    } else {
                        // Create new position
                        const { data: newPosition, error: insertError } = await supabase
                            .from('positions')
                            .insert({
                                user_id: user.id,
                                portfolio_id: portfolioId,
                                ticker: upperTicker,
                                qty: input.qty,
                                avg_cost: input.price,
                                opened_at: input.transactionDate,
                            })
                            .select()
                            .single();

                        if (insertError) {
                            console.error('Position insert error:', insertError);
                            throw insertError;
                        }
                        positionId = newPosition.id;
                    }

                    // Record the transaction
                    // DRIP is recorded as 'buy' type since shares are being purchased
                    const { error: txError } = await supabase
                        .from('transactions')
                        .insert({
                            user_id: user.id,
                            position_id: positionId,
                            type: 'buy', // Both buy and DRIP use 'buy' type
                            qty: input.qty,
                            price: input.price,
                            amount: null, // amount is for dividends only
                            fee: null,
                            ts: input.transactionDate,
                            note: input.type === 'drip'
                                ? `DRIP: ${input.note || 'Dividend reinvestment'}`
                                : (input.note || null),
                        });

                    if (txError) {
                        console.error('Transaction insert error:', txError);
                        throw txError;
                    }
                    break;
                }

                case 'sell': {
                    if (!existingPosition) {
                        throw new Error(`No position found for ${upperTicker}`);
                    }

                    if (input.qty > currentQty) {
                        throw new Error(`Cannot sell ${input.qty} shares. Only ${currentQty} available.`);
                    }

                    const newTotalQty = currentQty - input.qty;

                    if (newTotalQty === 0) {
                        // Delete position if all shares sold
                        const { error: deleteError } = await supabase
                            .from('positions')
                            .delete()
                            .eq('id', existingPosition.id);

                        if (deleteError) {
                            console.error('Position delete error:', deleteError);
                            throw deleteError;
                        }
                    } else {
                        // Update position (average cost stays the same on sell)
                        const { error: updateError } = await supabase
                            .from('positions')
                            .update({
                                qty: newTotalQty,
                                updated_at: new Date().toISOString(),
                            })
                            .eq('id', existingPosition.id);

                        if (updateError) {
                            console.error('Position update error:', updateError);
                            throw updateError;
                        }
                    }

                    // Record the transaction
                    const { error: txError } = await supabase
                        .from('transactions')
                        .insert({
                            user_id: user.id,
                            position_id: existingPosition.id,
                            type: 'sell',
                            qty: input.qty,
                            price: input.price,
                            amount: null,
                            fee: null,
                            ts: input.transactionDate,
                            note: input.note || null,
                        });

                    if (txError) {
                        console.error('Transaction insert error:', txError);
                        throw txError;
                    }
                    break;
                }

                case 'dividend': {
                    // Cash dividend (not reinvested)
                    if (!existingPosition) {
                        throw new Error(`No position found for ${upperTicker}`);
                    }

                    const dividendAmount = input.amount || (input.qty * input.price);

                    const { error: txError } = await supabase
                        .from('transactions')
                        .insert({
                            user_id: user.id,
                            position_id: existingPosition.id,
                            type: 'dividend',
                            qty: null,       // No shares for cash dividend
                            price: null,     // No price for cash dividend
                            amount: dividendAmount,
                            fee: null,
                            ts: input.transactionDate,
                            note: input.note || 'Cash dividend received',
                        });

                    if (txError) {
                        console.error('Transaction insert error:', txError);
                        throw txError;
                    }
                    break;
                }
            }

            setLoading(false);
            return { success: true };

        } catch (err) {
            console.error('Transaction error:', err);
            const errorMessage = err instanceof Error ? err.message : 'Transaction failed';
            setError(errorMessage);
            setLoading(false);
            return { success: false, error: errorMessage };
        }
    }, [portfolioId]);

    // Get transaction history for a position
    const getTransactionHistory = useCallback(async (positionId: string): Promise<Transaction[]> => {
        const supabase = createClient();
        const { data, error } = await supabase
            .from('transactions')
            .select('*')
            .eq('position_id', positionId)
            .order('ts', { ascending: false });

        if (error) throw error;
        return data || [];
    }, []);

    // Search for ticker (for autocomplete)
    const searchTicker = useCallback(async (query: string): Promise<{ symbol: string; name: string }[]> => {
        if (!query || query.length < 1) return [];

        const supabase = createClient();
        const { data, error } = await supabase
            .from('alph_stock_metadata')
            .select('symbol, name')
            .or(`symbol.ilike.${query}%,name.ilike.%${query}%`)
            .limit(10);

        if (error) {
            console.error('Search error:', error);
            return [];
        }

        return data || [];
    }, []);

    // Get current price for a ticker
    const getCurrentPrice = useCallback(async (ticker: string): Promise<number | null> => {
        const supabase = createClient();
        const { data, error } = await supabase
            .from('alpha_time_series_daily')
            .select('close')
            .eq('symbol', ticker.toUpperCase())
            .order('date', { ascending: false })
            .limit(1)
            .single();

        if (error) return null;
        return data?.close || null;
    }, []);

    return {
        loading,
        error,
        addTransaction,
        getPositions,
        getTransactionHistory,
        searchTicker,
        getCurrentPrice,
    };
}