// lib/hooks/usePortfolioGoals.ts
// Hook for managing portfolio goals and calculating rebalancing suggestions

'use client';

import { useState, useEffect, useCallback } from 'react';
import { createClient } from '@/utils/supabase/client';

// ==========================================
// Types
// ==========================================

export type GoalType =
    | 'monthly_income'
    | 'annual_income'
    | 'sector_allocation'
    | 'position_allocation'
    | 'min_yield'
    | 'max_yield'
    | 'dividend_growth';

export interface PortfolioGoal {
    id: string;
    user_id: string;
    portfolio_id: string;
    goal_type: GoalType;
    target_value: number;
    target_sector: string | null;
    target_ticker: string | null;
    target_date: string | null;
    priority: number;
    is_active: boolean;
    created_at: string;
    updated_at: string;
}

export interface GoalInput {
    goal_type: GoalType;
    target_value: number;
    target_sector?: string;
    target_ticker?: string;
    target_date?: string;
    priority?: number;
}

export interface GoalProgress {
    goal: PortfolioGoal;
    currentValue: number;
    progressPercent: number;
    isAchieved: boolean;
    isOverLimit: boolean; // For max limits
    gap: number; // Difference between current and target
    statusColor: 'green' | 'yellow' | 'red';
    statusText: string;
}

export interface SectorAllocation {
    sector: string;
    currentPercent: number;
    currentValue: number;
    targetPercent: number | null;
    difference: number;
    action: 'buy' | 'sell' | 'hold';
    suggestedAmount: number;
}

export interface PositionAllocation {
    ticker: string;
    name: string;
    currentPercent: number;
    currentValue: number;
    maxPercent: number | null;
    isOverweight: boolean;
    excessAmount: number;
}

export interface RebalanceSuggestion {
    ticker: string;
    name: string;
    action: 'buy' | 'sell';
    reason: string;
    suggestedShares: number;
    suggestedAmount: number;
    currentPercent: number;
    targetPercent: number;
}

export interface ContributionSimulation {
    amount: number;
    allocations: {
        ticker: string;
        name: string;
        shares: number;
        amount: number;
        reason: string;
    }[];
    projectedIncome: {
        monthly: number;
        annual: number;
        increase: number;
    };
}

// ==========================================
// Goal Labels & Descriptions
// ==========================================

export const GOAL_TYPE_INFO: Record<GoalType, { label: string; description: string; unit: string; icon: string }> = {
    monthly_income: {
        label: 'Monthly Income',
        description: 'Target monthly dividend income',
        unit: '$',
        icon: '💰',
    },
    annual_income: {
        label: 'Annual Income',
        description: 'Target annual dividend income',
        unit: '$',
        icon: '📈',
    },
    sector_allocation: {
        label: 'Sector Limit',
        description: 'Maximum allocation to a sector',
        unit: '%',
        icon: '🏢',
    },
    position_allocation: {
        label: 'Position Limit',
        description: 'Maximum allocation to single stock',
        unit: '%',
        icon: '📊',
    },
    min_yield: {
        label: 'Minimum Yield',
        description: 'Target minimum portfolio yield',
        unit: '%',
        icon: '⬆️',
    },
    max_yield: {
        label: 'Maximum Yield',
        description: 'Maximum yield (avoid yield traps)',
        unit: '%',
        icon: '⬇️',
    },
    dividend_growth: {
        label: 'Dividend Growth',
        description: 'Target annual dividend growth rate',
        unit: '%',
        icon: '🌱',
    },
};

// ==========================================
// Main Hook
// ==========================================

export function usePortfolioGoals(portfolioId: string | null) {
    const [goals, setGoals] = useState<PortfolioGoal[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // Fetch goals
    const fetchGoals = useCallback(async () => {
        if (!portfolioId) {
            setGoals([]);
            setLoading(false);
            return;
        }

        try {
            setLoading(true);
            const supabase = createClient();

            const { data, error: fetchError } = await supabase
                .from('portfolio_goals')
                .select('*')
                .eq('portfolio_id', portfolioId)
                .eq('is_active', true)
                .order('priority', { ascending: true });

            if (fetchError) throw fetchError;
            setGoals(data || []);
        } catch (err) {
            console.error('Error fetching goals:', err);
            setError(err instanceof Error ? err.message : 'Failed to fetch goals');
        } finally {
            setLoading(false);
        }
    }, [portfolioId]);

    useEffect(() => {
        fetchGoals();
    }, [fetchGoals]);

    // Add goal
    const addGoal = useCallback(async (input: GoalInput): Promise<{ success: boolean; error?: string }> => {
        if (!portfolioId) {
            return { success: false, error: 'No portfolio selected' };
        }

        try {
            const supabase = createClient();
            const { data: { user } } = await supabase.auth.getUser();

            if (!user) {
                return { success: false, error: 'Not authenticated' };
            }

            const { error: insertError } = await supabase
                .from('portfolio_goals')
                .insert({
                    user_id: user.id,
                    portfolio_id: portfolioId,
                    goal_type: input.goal_type,
                    target_value: input.target_value,
                    target_sector: input.target_sector || null,
                    target_ticker: input.target_ticker || null,
                    target_date: input.target_date || null,
                    priority: input.priority || 1,
                });

            if (insertError) throw insertError;

            await fetchGoals();
            return { success: true };
        } catch (err) {
            console.error('Error adding goal:', err);
            return { success: false, error: err instanceof Error ? err.message : 'Failed to add goal' };
        }
    }, [portfolioId, fetchGoals]);

    // Update goal
    const updateGoal = useCallback(async (
        goalId: string,
        updates: Partial<GoalInput>
    ): Promise<{ success: boolean; error?: string }> => {
        try {
            const supabase = createClient();

            const { error: updateError } = await supabase
                .from('portfolio_goals')
                .update({
                    ...updates,
                    updated_at: new Date().toISOString(),
                })
                .eq('id', goalId);

            if (updateError) throw updateError;

            await fetchGoals();
            return { success: true };
        } catch (err) {
            console.error('Error updating goal:', err);
            return { success: false, error: err instanceof Error ? err.message : 'Failed to update goal' };
        }
    }, [fetchGoals]);

    // Delete goal (soft delete by setting is_active = false)
    const deleteGoal = useCallback(async (goalId: string): Promise<{ success: boolean; error?: string }> => {
        try {
            const supabase = createClient();

            const { error: deleteError } = await supabase
                .from('portfolio_goals')
                .update({ is_active: false, updated_at: new Date().toISOString() })
                .eq('id', goalId);

            if (deleteError) throw deleteError;

            await fetchGoals();
            return { success: true };
        } catch (err) {
            console.error('Error deleting goal:', err);
            return { success: false, error: err instanceof Error ? err.message : 'Failed to delete goal' };
        }
    }, [fetchGoals]);

    return {
        goals,
        loading,
        error,
        fetchGoals,
        addGoal,
        updateGoal,
        deleteGoal,
    };
}

// ==========================================
// Goal Progress Calculator
// ==========================================

export function calculateGoalProgress(
    goal: PortfolioGoal,
    portfolioData: {
        totalValue: number;
        annualIncome: number;
        monthlyIncome: number;
        avgYield: number;
        sectorAllocations: { sector: string; percent: number }[];
        positionAllocations: { ticker: string; percent: number }[];
        dividendGrowthRate: number | null;
    }
): GoalProgress {
    let currentValue = 0;
    let isOverLimit = false;

    switch (goal.goal_type) {
        case 'monthly_income':
            currentValue = portfolioData.monthlyIncome;
            break;
        case 'annual_income':
            currentValue = portfolioData.annualIncome;
            break;
        case 'sector_allocation':
            const sectorAlloc = portfolioData.sectorAllocations.find(
                s => s.sector === goal.target_sector
            );
            currentValue = sectorAlloc?.percent || 0;
            isOverLimit = currentValue > goal.target_value;
            break;
        case 'position_allocation':
            const posAlloc = portfolioData.positionAllocations.find(
                p => p.ticker === goal.target_ticker
            );
            currentValue = posAlloc?.percent || 0;
            isOverLimit = currentValue > goal.target_value;
            break;
        case 'min_yield':
            currentValue = portfolioData.avgYield;
            break;
        case 'max_yield':
            currentValue = portfolioData.avgYield;
            isOverLimit = currentValue > goal.target_value;
            break;
        case 'dividend_growth':
            currentValue = portfolioData.dividendGrowthRate || 0;
            break;
    }

    const isLimitGoal = ['sector_allocation', 'position_allocation', 'max_yield'].includes(goal.goal_type);

    let progressPercent: number;
    let isAchieved: boolean;
    let gap: number;
    let statusColor: 'green' | 'yellow' | 'red';
    let statusText: string;

    if (isLimitGoal) {
        // For limit goals, being under is good
        progressPercent = goal.target_value > 0 ? (currentValue / goal.target_value) * 100 : 0;
        isAchieved = currentValue <= goal.target_value;
        gap = currentValue - goal.target_value;

        if (currentValue <= goal.target_value * 0.8) {
            statusColor = 'green';
            statusText = 'Well within limit';
        } else if (currentValue <= goal.target_value) {
            statusColor = 'yellow';
            statusText = 'Approaching limit';
        } else {
            statusColor = 'red';
            statusText = 'Over limit';
        }
    } else {
        // For target goals, reaching target is good
        progressPercent = goal.target_value > 0 ? (currentValue / goal.target_value) * 100 : 0;
        isAchieved = currentValue >= goal.target_value;
        gap = goal.target_value - currentValue;

        if (progressPercent >= 100) {
            statusColor = 'green';
            statusText = 'Goal achieved!';
        } else if (progressPercent >= 75) {
            statusColor = 'yellow';
            statusText = 'Almost there';
        } else {
            statusColor = 'red';
            statusText = 'In progress';
        }
    }

    return {
        goal,
        currentValue,
        progressPercent: Math.min(progressPercent, 150), // Cap at 150% for display
        isAchieved,
        isOverLimit,
        gap,
        statusColor,
        statusText,
    };
}

// ==========================================
// Rebalancing Calculator
// ==========================================

export function calculateRebalanceSuggestions(
    holdings: {
        ticker: string;
        name: string;
        currentValue: number;
        currentPrice: number;
        yield: number;
        sector: string;
    }[],
    goals: PortfolioGoal[],
    totalValue: number
): RebalanceSuggestion[] {
    const suggestions: RebalanceSuggestion[] = [];

    // Get sector allocation goals
    const sectorGoals = goals.filter(g => g.goal_type === 'sector_allocation');
    const positionGoals = goals.filter(g => g.goal_type === 'position_allocation');

    // Calculate current allocations by sector
    const sectorValues = new Map<string, number>();
    holdings.forEach(h => {
        sectorValues.set(h.sector, (sectorValues.get(h.sector) || 0) + h.currentValue);
    });

    // Check for overweight sectors
    sectorGoals.forEach(goal => {
        const currentValue = sectorValues.get(goal.target_sector!) || 0;
        const currentPercent = totalValue > 0 ? (currentValue / totalValue) * 100 : 0;

        if (currentPercent > goal.target_value) {
            // Find holdings in this sector to suggest selling
            const sectorHoldings = holdings.filter(h => h.sector === goal.target_sector);
            const excessPercent = currentPercent - goal.target_value;
            const excessValue = (excessPercent / 100) * totalValue;

            // Suggest selling the lowest yield stock in the sector
            const sortedByYield = [...sectorHoldings].sort((a, b) => a.yield - b.yield);
            if (sortedByYield.length > 0) {
                const toSell = sortedByYield[0];
                const sharesToSell = Math.ceil(excessValue / toSell.currentPrice);

                suggestions.push({
                    ticker: toSell.ticker,
                    name: toSell.name,
                    action: 'sell',
                    reason: `${goal.target_sector} sector is ${currentPercent.toFixed(1)}% (limit: ${goal.target_value}%)`,
                    suggestedShares: sharesToSell,
                    suggestedAmount: sharesToSell * toSell.currentPrice,
                    currentPercent,
                    targetPercent: goal.target_value,
                });
            }
        }
    });

    // Check for overweight positions
    positionGoals.forEach(goal => {
        const holding = holdings.find(h => h.ticker === goal.target_ticker);
        if (!holding) return;

        const currentPercent = totalValue > 0 ? (holding.currentValue / totalValue) * 100 : 0;

        if (currentPercent > goal.target_value) {
            const excessPercent = currentPercent - goal.target_value;
            const excessValue = (excessPercent / 100) * totalValue;
            const sharesToSell = Math.ceil(excessValue / holding.currentPrice);

            suggestions.push({
                ticker: holding.ticker,
                name: holding.name,
                action: 'sell',
                reason: `Position is ${currentPercent.toFixed(1)}% of portfolio (limit: ${goal.target_value}%)`,
                suggestedShares: sharesToSell,
                suggestedAmount: sharesToSell * holding.currentPrice,
                currentPercent,
                targetPercent: goal.target_value,
            });
        }
    });

    return suggestions;
}

// ==========================================
// Contribution Simulator
// ==========================================

export function simulateContribution(
    amount: number,
    holdings: {
        ticker: string;
        name: string;
        currentValue: number;
        currentPrice: number;
        yield: number;
        annualIncome: number;
        sector: string;
    }[],
    goals: PortfolioGoal[],
    totalValue: number,
    currentAnnualIncome: number
): ContributionSimulation {
    const allocations: ContributionSimulation['allocations'] = [];
    let remainingAmount = amount;

    // Get income goals
    const incomeGoal = goals.find(g => g.goal_type === 'annual_income' || g.goal_type === 'monthly_income');
    const sectorLimits = goals.filter(g => g.goal_type === 'sector_allocation');
    const positionLimits = goals.filter(g => g.goal_type === 'position_allocation');

    // Calculate current allocations
    const sectorAllocations = new Map<string, number>();
    holdings.forEach(h => {
        const pct = totalValue > 0 ? (h.currentValue / totalValue) * 100 : 0;
        sectorAllocations.set(h.sector, (sectorAllocations.get(h.sector) || 0) + pct);
    });

    // Sort holdings by yield (prefer higher yield for income goals)
    const sortedHoldings = [...holdings].sort((a, b) => b.yield - a.yield);

    // Allocate contribution
    for (const holding of sortedHoldings) {
        if (remainingAmount <= 0) break;

        // Check if adding to this position would violate limits
        const currentPct = totalValue > 0 ? (holding.currentValue / totalValue) * 100 : 0;
        const positionLimit = positionLimits.find(g => g.target_ticker === holding.ticker);
        const sectorLimit = sectorLimits.find(g => g.target_sector === holding.sector);

        // Calculate how much we can add
        let maxAdd = remainingAmount;

        if (positionLimit) {
            const newTotalValue = totalValue + amount;
            const maxValue = (positionLimit.target_value / 100) * newTotalValue;
            const canAdd = maxValue - holding.currentValue;
            if (canAdd > 0) {
                maxAdd = Math.min(maxAdd, canAdd);
            } else {
                continue; // Skip this position
            }
        }

        if (sectorLimit) {
            const currentSectorPct = sectorAllocations.get(holding.sector) || 0;
            if (currentSectorPct >= sectorLimit.target_value) {
                continue; // Skip positions in maxed-out sectors
            }
        }

        // Allocate a portion (spread across multiple stocks)
        const toAllocate = Math.min(maxAdd, remainingAmount * 0.3); // Max 30% to single stock
        const shares = Math.floor(toAllocate / holding.currentPrice);

        if (shares > 0) {
            const actualAmount = shares * holding.currentPrice;
            allocations.push({
                ticker: holding.ticker,
                name: holding.name,
                shares,
                amount: actualAmount,
                reason: `High yield (${holding.yield.toFixed(2)}%)`,
            });
            remainingAmount -= actualAmount;
        }
    }

    // If there's remaining amount and we couldn't allocate, suggest the highest yield stock
    if (remainingAmount > 100 && allocations.length === 0 && sortedHoldings.length > 0) {
        const topYield = sortedHoldings[0];
        const shares = Math.floor(remainingAmount / topYield.currentPrice);
        if (shares > 0) {
            allocations.push({
                ticker: topYield.ticker,
                name: topYield.name,
                shares,
                amount: shares * topYield.currentPrice,
                reason: `Highest yield in portfolio (${topYield.yield.toFixed(2)}%)`,
            });
        }
    }

    // Calculate projected income
    const additionalIncome = allocations.reduce((sum, a) => {
        const holding = holdings.find(h => h.ticker === a.ticker);
        if (!holding) return sum;
        const incomePerShare = holding.annualIncome / (holding.currentValue / holding.currentPrice);
        return sum + (a.shares * incomePerShare);
    }, 0);

    const newAnnualIncome = currentAnnualIncome + additionalIncome;

    return {
        amount,
        allocations,
        projectedIncome: {
            monthly: newAnnualIncome / 12,
            annual: newAnnualIncome,
            increase: additionalIncome,
        },
    };
}