// lib/types/database.ts
// Database Types for DividendFlow
// Updated to match ACTUAL existing tables (no modifications)

// ==========================================
// Core Portfolio Types
// ==========================================

export type PortfolioCode = 'dgi' | 'hy' | 'growth' | 'politico';
export type PortfolioStatus = 'active' | 'paused' | 'closed';
export type RiskTolerance = 'conservative' | 'moderate' | 'aggressive';

export interface Portfolio {
    id: string;
    user_id: string;
    code: PortfolioCode;
    name: string;
    goal_text: string | null;
    initial_capital: number;
    monthly_contribution: number;
    next_contribution_date: string | null;
    rebalance_frequency: string | null;
    risk_tolerance: RiskTolerance | null;
    status: PortfolioStatus;
    current_cash: number;
    created_at: string;
    updated_at: string;
}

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

// ==========================================
// Transactions (YOUR EXISTING TABLE)
// ==========================================

export type TransactionType = 'buy' | 'sell' | 'dividend' | 'fee';

export interface Transaction {
    id: string;
    user_id: string;
    position_id: string;
    type: TransactionType;
    qty: number | null;        // Required for buy/sell, null for dividend/fee
    price: number | null;      // Required for buy/sell, null for dividend/fee
    fee: number | null;
    amount: number | null;     // Required for dividend/fee, null for buy/sell
    ts: string;                // Timestamp
    note: string | null;
    signal_id: string | null;  // Link to signals table
    created_at: string;
    updated_at: string;
}

// ==========================================
// Alpha Vantage Market Data Types
// ==========================================

export interface StockMetadata {
    id: number;
    symbol: string;
    asset_type: string | null;
    name: string | null;
    description: string | null;
    cik: string | null;
    exchange: string | null;
    currency: string | null;
    country: string | null;
    sector: string | null;
    industry: string | null;
    address: string | null;
    official_site: string | null;
    fiscal_year_end: string | null;
    latest_quarter: string | null;

    // Financial Metrics
    market_capitalization: number | null;
    ebitda: number | null;
    pe_ratio: number | null;
    peg_ratio: number | null;
    book_value: number | null;
    dividend_per_share: number | null;
    dividend_yield: number | null;
    eps: number | null;
    revenue_per_share_ttm: number | null;
    profit_margin: number | null;
    operating_margin_ttm: number | null;
    return_on_assets_ttm: number | null;
    return_on_equity_ttm: number | null;
    revenue_ttm: number | null;
    gross_profit_ttm: number | null;
    diluted_eps_ttm: number | null;
    quarterly_earnings_growth_yoy: number | null;
    quarterly_revenue_growth_yoy: number | null;

    // Analyst Ratings
    analyst_target_price: number | null;
    analyst_rating_strong_buy: number | null;
    analyst_rating_buy: number | null;
    analyst_rating_hold: number | null;
    analyst_rating_sell: number | null;
    analyst_rating_strong_sell: number | null;

    // Valuation Metrics
    trailing_pe: number | null;
    forward_pe: number | null;
    price_to_sales_ratio_ttm: number | null;
    price_to_book_ratio: number | null;
    ev_to_revenue: number | null;
    ev_to_ebitda: number | null;
    beta: number | null;

    // Stock Metrics
    week_52_high: number | null;
    week_52_low: number | null;
    day_50_moving_average: number | null;
    day_200_moving_average: number | null;
    shares_outstanding: number | null;
    shares_float: number | null;
    percent_insiders: number | null;
    percent_institutions: number | null;

    // Dividend Dates
    dividend_date: string | null;
    ex_dividend_date: string | null;
    // NOTE: dividend_frequency is NOT in this table
    // Use dividend_frequency_cache table instead

    created_at: string;
    updated_at: string;
}

export interface DividendRecord {
    id: number;
    symbol: string;
    ex_dividend_date: string;
    declaration_date: string | null;
    record_date: string | null;
    payment_date: string | null;
    amount: number;
    created_at: string;
    updated_at: string;
}

export interface IncomeStatement {
    id: number;
    symbol: string;
    fiscal_date_ending: string;
    report_type: 'annual' | 'quarterly';
    reported_currency: string | null;
    gross_profit: number | null;
    total_revenue: number | null;
    cost_of_revenue: number | null;
    cost_of_goods_and_services_sold: number | null;
    operating_income: number | null;
    selling_general_and_administrative: number | null;
    research_and_development: number | null;
    operating_expenses: number | null;
    investment_income_net: number | null;
    net_interest_income: number | null;
    interest_income: number | null;
    interest_expense: number | null;
    non_interest_income: number | null;
    other_non_operating_income: number | null;
    depreciation: number | null;
    depreciation_and_amortization: number | null;
    income_before_tax: number | null;
    income_tax_expense: number | null;
    interest_and_debt_expense: number | null;
    net_income_from_continuing_operations: number | null;
    comprehensive_income_net_of_tax: number | null;
    ebit: number | null;
    ebitda: number | null;
    net_income: number | null;
    created_at: string;
    updated_at: string;
}

export interface CashFlow {
    id: number;
    symbol: string;
    fiscal_date_ending: string;
    report_type: 'annual' | 'quarterly';
    reported_currency: string | null;
    operating_cashflow: number | null;
    payments_for_operating_activities: number | null;
    proceeds_from_operating_activities: number | null;
    change_in_operating_liabilities: number | null;
    change_in_operating_assets: number | null;
    depreciation_depletion_and_amortization: number | null;
    capital_expenditures: number | null;
    change_in_receivables: number | null;
    change_in_inventory: number | null;
    profit_loss: number | null;
    cashflow_from_investment: number | null;
    cashflow_from_financing: number | null;
    proceeds_from_repayments_of_short_term_debt: number | null;
    payments_for_repurchase_of_common_stock: number | null;
    payments_for_repurchase_of_equity: number | null;
    payments_for_repurchase_of_preferred_stock: number | null;
    dividend_payout: number | null;
    dividend_payout_common_stock: number | null;
    dividend_payout_preferred_stock: number | null;
    proceeds_from_issuance_of_common_stock: number | null;
    proceeds_from_issuance_of_long_term_debt_and_capital_securities: number | null;
    proceeds_from_issuance_of_preferred_stock: number | null;
    proceeds_from_repurchase_of_equity: number | null;
    proceeds_from_sale_of_treasury_stock: number | null;
    change_in_cash_and_cash_equivalents: number | null;
    change_in_exchange_rate: number | null;
    net_income: number | null;
    created_at: string;
    updated_at: string;
}

export interface Earnings {
    id: number;
    symbol: string;
    fiscal_date_ending: string;
    report_type: 'annual' | 'quarterly';
    reported_eps: number | null;
    reported_date: string | null;
    estimated_eps: number | null;
    surprise: number | null;
    surprise_percentage: number | null;
    report_time: string | null;
    created_at: string;
    updated_at: string;
}

export interface DailyPrice {
    id: number;
    symbol: string;
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;
    created_at: string;
    updated_at: string;
}

// ==========================================
// Signals Table (YOUR EXISTING TABLE)
// ==========================================

export interface Signal {
    id: string;
    signal_type: string;
    ticker: string | null;
    member_id: string | null;
    committee_id: string | null;
    bill_id: string | null;
    score: number;
    rationale: string;
    window_start: string;
    window_end: string;
    created_at: string;
}

// ==========================================
// NEW Feature Types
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

export interface WatchlistItem {
    id: string;
    user_id: string;
    portfolio_id: string | null;
    ticker: string;
    target_price: number | null;
    target_yield: number | null;
    target_pe: number | null;
    notes: string | null;
    thesis: string | null;
    added_at: string;
    updated_at: string;
}

export type AgentType =
    | 'dividend_safety'
    | 'growth_potential'
    | 'value_analysis'
    | 'income_fit'
    | 'portfolio_fit'
    | 'sector_analysis'
    | 'risk_assessment'
    | 'comprehensive';

export type Recommendation =
    | 'strong_buy'
    | 'buy'
    | 'hold'
    | 'sell'
    | 'strong_sell'
    | 'watch';

export interface AIAnalysis {
    id: string;
    user_id: string;
    ticker: string;
    portfolio_id: string | null;
    agent_type: AgentType;
    analysis_json: Record<string, unknown>;
    score: number | null;
    recommendation: Recommendation | null;
    rationale: string | null;
    key_metrics: Record<string, unknown> | null;
    created_at: string;
    expires_at: string;
    is_stale: boolean;
    request_context: Record<string, unknown> | null;
}

// Dividend Frequency Cache (computed, not from Alpha Vantage)
export type DividendFrequency = 'Monthly' | 'Quarterly' | 'Semi-Annual' | 'Annual' | 'Irregular' | 'None';

export interface DividendFrequencyCache {
    symbol: string;
    frequency: DividendFrequency;
    payments_per_year: number | null;
    last_calculated: string;
    consecutive_years: number | null;
    growth_streak: number | null;
    avg_growth_rate: number | null;
    created_at: string;
    updated_at: string;
}

// ==========================================
// Enriched/Computed Types (from Views)
// ==========================================

export interface HoldingEnriched {
    position_id: string;
    user_id: string;
    portfolio_id: string;
    ticker: string;
    qty: number;
    avg_cost: number;
    opened_at: string | null;
    notes: string | null;

    // From stock metadata
    name: string | null;
    sector: string | null;
    industry: string | null;
    dividend_per_share: number | null;
    dividend_yield: number | null;
    pe_ratio: number | null;
    market_capitalization: number | null;
    ex_dividend_date: string | null;

    // From dividend_frequency_cache
    dividend_frequency: DividendFrequency;

    // Current price
    current_price: number | null;
    price_date: string | null;

    // Computed
    cost_basis: number;
    current_value: number;
    unrealized_gain: number;
    unrealized_gain_pct: number;
    annual_income: number;
    yield_on_current: number;
    yield_on_cost: number;
}

export interface PortfolioSummary {
    portfolio_id: string;
    user_id: string;
    name: string;
    code: PortfolioCode;
    goal_text: string | null;
    risk_tolerance: RiskTolerance | null;
    current_cash: number;
    monthly_contribution: number;

    // Aggregates
    position_count: number;
    total_cost_basis: number;
    total_value: number;
    total_unrealized_gain: number;
    total_gain_pct: number;
    total_annual_income: number;
    avg_yield: number;
    total_portfolio_value: number;
}

export interface UpcomingDividend {
    user_id: string;
    portfolio_id: string;
    portfolio_name: string;
    ticker: string;
    company_name: string | null;
    shares: number;
    ex_dividend_date: string;
    payment_date: string | null;
    dividend_per_share: number;
    expected_income: number;
}

export interface TransactionEnriched extends Transaction {
    ticker: string;
    portfolio_id: string;
    portfolio_name: string;
    company_name: string | null;
    total_value: number;
}

// ==========================================
// UI Component Types (what components expect)
// ==========================================

// Maps to your current portfolio-data.ts structure
export interface UIHolding {
    symbol: string;
    name: string;
    shares: number;
    avgCost: number;
    currentPrice: number;
    dividend: number;
    yield: number;
    annualIncome: number;
    nextPayout: string;
    frequency: string;
    sector: string;
}

export interface UIPortfolio {
    id: string;
    name: string;
    holdings: UIHolding[];
    incomeData: { month: string; income: number }[];
    sectorData: { name: string; value: number; color: string }[];
    dividendEvents: {
        date: number;
        symbol: string;
        amount: number;
        type: 'payment' | 'ex-dividend';
    }[];
    upcomingPayouts: {
        symbol: string;
        name: string;
        amount: number;
        date: string;
        shares: number;
    }[];
    monthlyTotals: { month: string; amount: number }[];
    stats: {
        annualIncome: string;
        portfolioValue: string;      // Total = stocks + cash
        stocksValue: string;         // Just holdings value
        cashBalance: string;         // Available cash
        avgYield: string;
        nextPayoutAmount: string;
        nextPayoutDate: string;
    };
}

// ==========================================
// API Request/Response Types
// ==========================================

export interface ScreenerFilters {
    sectors?: string[];
    minYield?: number;
    maxYield?: number;
    minMarketCap?: number;
    maxPE?: number;
    minDividendGrowth?: number;
    dividendFrequency?: DividendFrequency[];
}

export interface ScreenerResult {
    ticker: string;
    name: string;
    sector: string;
    price: number;
    dividend_yield: number;
    pe_ratio: number;
    market_cap: number;
    dividend_frequency: DividendFrequency;
}

export interface AIAnalysisRequest {
    ticker: string;
    portfolio_id?: string;
    agent_type: AgentType;
    context?: Record<string, unknown>;
}

export interface AIAnalysisResponse {
    ticker: string;
    agent_type: AgentType;
    score: number;
    recommendation: Recommendation;
    rationale: string;
    details: Record<string, unknown>;
    cached: boolean;
    expires_at: string;
}

// ==========================================
// Input types for mutations
// ==========================================

export interface CreateTransactionInput {
    user_id: string;
    position_id: string;
    type: TransactionType;
    qty?: number;          // Required for buy/sell
    price?: number;        // Required for buy/sell
    fee?: number;
    amount?: number;       // Required for dividend/fee
    ts?: string;           // Defaults to now
    note?: string;
    signal_id?: string;
}

export interface CreatePositionInput {
    user_id: string;
    portfolio_id: string;
    ticker: string;
    qty: number;
    avg_cost: number;
    opened_at?: string;
    notes?: string;
}

export interface CreatePortfolioInput {
    user_id: string;
    code: PortfolioCode;
    name: string;
    goal_text?: string;
    initial_capital?: number;
    monthly_contribution?: number;
    risk_tolerance?: RiskTolerance;
}