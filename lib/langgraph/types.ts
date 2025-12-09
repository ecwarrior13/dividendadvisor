// lib/langgraph/types.ts
// Shared types for the LangGraph investment planning system
// Designed to be modular and reusable across the app (dividends, politicians, etc.)

// ==========================================
// Strategy & Risk Types
// ==========================================

export type StrategyType =
    | 'dividend_growth'
    | 'aggressive_growth'
    | 'value'
    | 'balanced'
    | 'high_yield'
    | 'total_return';

export type RiskTolerance = 'low' | 'moderate' | 'high';

// ==========================================
// Portfolio Goal (Normalized by Intake Planner)
// ==========================================

export interface PortfolioGoal {
    strategy_type: StrategyType;
    risk_tolerance: RiskTolerance;
    time_horizon_years: number | null;
    notes: string;
}

// ==========================================
// Constraints
// ==========================================

export interface PortfolioConstraints {
    max_position_pct: number;
    max_sector_pct: number;
    allow_fractional_shares: boolean;
    min_cash_reserve_pct: number;
}

// ==========================================
// Cash Information
// ==========================================

export interface CashInfo {
    starting_cash: number;
    monthly_deposits: number;
    available_to_invest: number;
}

// ==========================================
// Holding (Normalized)
// ==========================================

export interface NormalizedHolding {
    ticker: string;
    shares: number;
    cost_basis: number | null;
    current_price?: number;
    current_value?: number;
    sector?: string;
    annual_income?: number;
}

// ==========================================
// Ticker Universe
// ==========================================

export interface TickerUniverse {
    allowed_tickers: string[];
    excluded_tickers: string[];
}

// ==========================================
// Debug/Trace Information
// ==========================================

export interface DebugTrace {
    agent_id: string;
    timestamp: string;
    message: string;
}

// ==========================================
// Agent Output Types
// ==========================================

export interface IntakePlannerOutput {
    portfolio_goal: PortfolioGoal;
    constraints: PortfolioConstraints;
    cash: CashInfo;
    current_holdings: NormalizedHolding[];
    universe: TickerUniverse;
}

// Future agent outputs
export interface FundamentalsAnalysisOutput {
    ticker: string;
    metrics: {
        pe_ratio: number | null;
        dividend_yield: number | null;
        payout_ratio: number | null;
        debt_to_equity: number | null;
        revenue_growth_5yr: number | null;
        dividend_growth_5yr: number | null;
    };
    score: number;
    recommendation: string;
}

export interface RiskAnalysisOutput {
    portfolio_beta: number;
    concentration_risk: string;
    sector_risks: { sector: string; risk_level: string }[];
    recommendations: string[];
}

export interface AllocationRecommendation {
    ticker: string;
    action: 'buy' | 'sell' | 'hold' | 'trim' | 'add';
    current_allocation_pct: number;
    target_allocation_pct: number;
    shares_to_trade: number;
    estimated_value: number;
    rationale: string;
}

export interface InvestmentPlanOutput {
    summary: string;
    recommendations: AllocationRecommendation[];
    projected_annual_income: number;
    projected_yield: number;
    risk_assessment: string;
    next_steps: string[];
}

// ==========================================
// Raw Input (from UI)
// ==========================================

export interface InvestmentPlanInput {
    // From portfolio
    portfolio_id: string;
    portfolio_name: string;
    current_holdings: {
        symbol: string;
        shares: number;
        avgCost: number;
        currentPrice: number;
        sector: string;
        annualIncome: number;
    }[];

    // User preferences
    portfolio_goal: string;
    strategy_type: string;
    risk_level: string;
    time_horizon: string;

    // Capital
    starting_cash: string;
    monthly_deposits: string;

    // Constraints
    max_position_pct: string;
    max_sector_pct: string;
    min_cash_reserved_pct: string;
    allow_fractional: boolean;

    // Research
    tickers_to_research: string[];

    // Notes
    notes: string;
}

// ==========================================
// Agent Prompt Interface
// ==========================================

export interface AgentPrompt {
    id: string;
    name: string;
    systemPrompt: string;
    analysisPrompt: (context: string) => string;
}