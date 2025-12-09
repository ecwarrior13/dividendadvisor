// lib/types/db-types.ts

export interface CompanyOverview {
    id?: number; // Optional because it's auto-generated
    symbol: string;
    asset_type?: string | null;
    name?: string | null;
    description?: string | null;
    cik?: string | null;
    exchange?: string | null;
    currency?: string | null;
    country?: string | null;
    sector?: string | null;
    industry?: string | null;
    address?: string | null;
    official_site?: string | null;
    fiscal_year_end?: string | null;
    latest_quarter?: string | null;

    // Financial Metrics
    market_capitalization?: number | null;
    ebitda?: number | null;
    pe_ratio?: number | null;
    peg_ratio?: number | null;
    book_value?: number | null;
    dividend_per_share?: number | null;
    dividend_yield?: number | null;
    eps?: number | null;
    revenue_per_share_ttm?: number | null;
    profit_margin?: number | null;
    operating_margin_ttm?: number | null;
    return_on_assets_ttm?: number | null;
    return_on_equity_ttm?: number | null;
    revenue_ttm?: number | null;
    gross_profit_ttm?: number | null;
    diluted_eps_ttm?: number | null;
    quarterly_earnings_growth_yoy?: number | null;
    quarterly_revenue_growth_yoy?: number | null;

    // Analyst Ratings
    analyst_target_price?: number | null;
    analyst_rating_strong_buy?: number | null;
    analyst_rating_buy?: number | null;
    analyst_rating_hold?: number | null;
    analyst_rating_sell?: number | null;
    analyst_rating_strong_sell?: number | null;

    // Valuation Metrics
    trailing_pe?: number | null;
    forward_pe?: number | null;
    price_to_sales_ratio_ttm?: number | null;
    price_to_book_ratio?: number | null;
    ev_to_revenue?: number | null;
    ev_to_ebitda?: number | null;
    beta?: number | null;

    // Stock Metrics
    week_52_high?: number | null;
    week_52_low?: number | null;
    day_50_moving_average?: number | null;
    day_200_moving_average?: number | null;
    shares_outstanding?: number | null;
    shares_float?: number | null;
    percent_insiders?: number | null;
    percent_institutions?: number | null;

    // Dividend Dates
    dividend_date?: string | null;
    ex_dividend_date?: string | null;

    // Timestamps (optional because they're auto-generated)
    created_at?: string;
    updated_at?: string;
}

export interface BalanceSheetRow {
    id?: number;
    symbol: string;
    fiscal_date_ending: string | null; // YYYY-MM-DD
    report_type: 'annual' | 'quarterly';
    reported_currency?: string | null;

    // Assets
    total_assets?: number | null;
    total_current_assets?: number | null;
    cash_and_cash_equivalents_at_carrying_value?: number | null;
    cash_and_short_term_investments?: number | null;
    inventory?: number | null;
    current_net_receivables?: number | null;
    total_non_current_assets?: number | null;
    property_plant_equipment?: number | null;
    accumulated_depreciation_amortization_ppe?: number | null;
    intangible_assets?: number | null;
    intangible_assets_excluding_goodwill?: number | null;
    goodwill?: number | null;
    investments?: number | null;
    long_term_investments?: number | null;
    short_term_investments?: number | null;
    other_current_assets?: number | null;
    other_non_current_assets?: number | null;

    // Liabilities
    total_liabilities?: number | null;
    total_current_liabilities?: number | null;
    current_accounts_payable?: number | null;
    deferred_revenue?: number | null;
    current_debt?: number | null;
    short_term_debt?: number | null;
    total_non_current_liabilities?: number | null;
    capital_lease_obligations?: number | null;
    long_term_debt?: number | null;
    current_long_term_debt?: number | null;
    long_term_debt_noncurrent?: number | null;
    short_long_term_debt_total?: number | null;
    other_current_liabilities?: number | null;
    other_non_current_liabilities?: number | null;

    // Equity
    total_shareholder_equity?: number | null;
    treasury_stock?: number | null;
    retained_earnings?: number | null;
    common_stock?: number | null;
    common_stock_shares_outstanding?: number | null;

    created_at?: string;
    updated_at?: string;
}

export interface EarningsRow {
    id?: number;
    symbol: string;
    fiscal_date_ending: string; // YYYY-MM-DD
    report_type: 'annual' | 'quarterly';

    // Common
    reported_eps?: number | null;

    // Quarterly specific
    reported_date?: string | null;
    estimated_eps?: number | null;
    surprise?: number | null;
    surprise_percentage?: number | null;
    report_time?: string | null;

    created_at?: string;
    updated_at?: string;
}

export interface IncomeStatementRow {
    id?: number;
    symbol: string;
    fiscal_date_ending: string | null; // YYYY-MM-DD
    report_type: 'annual' | 'quarterly';
    reported_currency?: string | null;

    // Revenue and Cost
    gross_profit?: number | null;
    total_revenue?: number | null;
    cost_of_revenue?: number | null;
    cost_of_goods_and_services_sold?: number | null;

    // Operating Income and Expenses
    operating_income?: number | null;
    selling_general_and_administrative?: number | null;
    research_and_development?: number | null;
    operating_expenses?: number | null;

    // Investment and Interest
    investment_income_net?: number | null;
    net_interest_income?: number | null;
    interest_income?: number | null;
    interest_expense?: number | null;
    non_interest_income?: number | null;
    other_non_operating_income?: number | null;

    // Depreciation and Amortization
    depreciation?: number | null;
    depreciation_and_amortization?: number | null;

    // Income and Tax
    income_before_tax?: number | null;
    income_tax_expense?: number | null;
    interest_and_debt_expense?: number | null;
    net_income_from_continuing_operations?: number | null;
    comprehensive_income_net_of_tax?: number | null;

    // Key Metrics
    ebit?: number | null;
    ebitda?: number | null;
    net_income?: number | null;

    created_at?: string;
    updated_at?: string;
}

export interface CashFlowRow {
    id?: number;
    symbol: string;
    fiscal_date_ending: string | null; // YYYY-MM-DD
    report_type: 'annual' | 'quarterly';
    reported_currency?: string | null;

    // Operating Activities
    operating_cashflow?: number | null;
    payments_for_operating_activities?: number | null;
    proceeds_from_operating_activities?: number | null;
    change_in_operating_liabilities?: number | null;
    change_in_operating_assets?: number | null;
    depreciation_depletion_and_amortization?: number | null;
    capital_expenditures?: number | null;
    change_in_receivables?: number | null;
    change_in_inventory?: number | null;
    profit_loss?: number | null;

    // Investment Activities
    cashflow_from_investment?: number | null;

    // Financing Activities
    cashflow_from_financing?: number | null;
    proceeds_from_repayments_of_short_term_debt?: number | null;
    payments_for_repurchase_of_common_stock?: number | null;
    payments_for_repurchase_of_equity?: number | null;
    payments_for_repurchase_of_preferred_stock?: number | null;

    // Dividends
    dividend_payout?: number | null;
    dividend_payout_common_stock?: number | null;
    dividend_payout_preferred_stock?: number | null;

    // Proceeds and Issuances
    proceeds_from_issuance_of_common_stock?: number | null;
    proceeds_from_issuance_of_long_term_debt_and_capital_securities?: number | null;
    proceeds_from_issuance_of_preferred_stock?: number | null;
    proceeds_from_repurchase_of_equity?: number | null;
    proceeds_from_sale_of_treasury_stock?: number | null;

    // Changes
    change_in_cash_and_cash_equivalents?: number | null;
    change_in_exchange_rate?: number | null;

    // Net Income
    net_income?: number | null;

    created_at?: string;
    updated_at?: string;
}

export interface TimeSeriesDailyRow {
    id?: number;
    symbol: string;
    date: string; // YYYY-MM-DD
    open: number;
    high: number;
    low: number;
    close: number;
    volume: number;

    created_at?: string;
    updated_at?: string;
}

export interface DividendRow {
    id?: number;
    symbol: string;
    ex_dividend_date: string; // YYYY-MM-DD
    declaration_date?: string | null;
    record_date?: string | null;
    payment_date?: string | null;
    amount: number;

    created_at?: string;
    updated_at?: string;
}
