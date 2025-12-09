// lib/mappers/company-mapper.ts
import type { CompanyOverview } from '../types/db-types';

/**
 * Maps Alpha Vantage API response to CompanyOverview database schema
 * @param apiData - Raw response from Alpha Vantage OVERVIEW endpoint
 * @returns CompanyOverview object ready for database insertion
 */
export function mapAlphaVantageToCompany(apiData: any): CompanyOverview {
    // Helper function to safely parse numeric values
    const parseNumber = (value: any): number | null => {
        if (value === null || value === undefined || value === '' || value === 'None') {
            return null;
        }
        const parsed = parseFloat(value);
        return isNaN(parsed) ? null : parsed;
    };

    // Helper function to safely parse integer values
    const parseIntValue = (value: any): number | null => {
        if (value === null || value === undefined || value === '' || value === 'None') {
            return null;
        }
        const parsed = Number(value);
        return isNaN(parsed) ? null : Math.floor(parsed);
    };

    // NEW: Helper function to safely parse date values
    const parseDate = (value: any): string | null => {
        if (value === null || value === undefined || value === '' || value === 'None' || value === '-') {
            return null;
        }
        // Validate date format (YYYY-MM-DD)
        const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
        if (!dateRegex.test(value)) {
            return null;
        }
        return value;
    };

    return {
        // Basic Information
        symbol: apiData.Symbol || null,
        asset_type: apiData.AssetType || null,
        name: apiData.Name || null,
        description: apiData.Description || null,
        cik: apiData.CIK || null,
        exchange: apiData.Exchange || null,
        currency: apiData.Currency || null,
        country: apiData.Country || null,
        sector: apiData.Sector || null,
        industry: apiData.Industry || null,
        address: apiData.Address || null,
        official_site: apiData.OfficialSite || null,
        fiscal_year_end: apiData.FiscalYearEnd || null,
        latest_quarter: parseDate(apiData.LatestQuarter), // Updated

        // Financial Metrics
        market_capitalization: parseNumber(apiData.MarketCapitalization),
        ebitda: parseNumber(apiData.EBITDA),
        pe_ratio: parseNumber(apiData.PERatio),
        peg_ratio: parseNumber(apiData.PEGRatio),
        book_value: parseNumber(apiData.BookValue),
        dividend_per_share: parseNumber(apiData.DividendPerShare),
        dividend_yield: parseNumber(apiData.DividendYield),
        eps: parseNumber(apiData.EPS),
        revenue_per_share_ttm: parseNumber(apiData.RevenuePerShareTTM),
        profit_margin: parseNumber(apiData.ProfitMargin),
        operating_margin_ttm: parseNumber(apiData.OperatingMarginTTM),
        return_on_assets_ttm: parseNumber(apiData.ReturnOnAssetsTTM),
        return_on_equity_ttm: parseNumber(apiData.ReturnOnEquityTTM),
        revenue_ttm: parseNumber(apiData.RevenueTTM),
        gross_profit_ttm: parseNumber(apiData.GrossProfitTTM),
        diluted_eps_ttm: parseNumber(apiData.DilutedEPSTTM),
        quarterly_earnings_growth_yoy: parseNumber(apiData.QuarterlyEarningsGrowthYOY),
        quarterly_revenue_growth_yoy: parseNumber(apiData.QuarterlyRevenueGrowthYOY),

        // Analyst Ratings
        analyst_target_price: parseNumber(apiData.AnalystTargetPrice),
        analyst_rating_strong_buy: parseIntValue(apiData.AnalystRatingStrongBuy),
        analyst_rating_buy: parseIntValue(apiData.AnalystRatingBuy),
        analyst_rating_hold: parseIntValue(apiData.AnalystRatingHold),
        analyst_rating_sell: parseIntValue(apiData.AnalystRatingSell),
        analyst_rating_strong_sell: parseIntValue(apiData.AnalystRatingStrongSell),

        // Valuation Metrics
        trailing_pe: parseNumber(apiData.TrailingPE),
        forward_pe: parseNumber(apiData.ForwardPE),
        price_to_sales_ratio_ttm: parseNumber(apiData.PriceToSalesRatioTTM),
        price_to_book_ratio: parseNumber(apiData.PriceToBookRatio),
        ev_to_revenue: parseNumber(apiData.EVToRevenue),
        ev_to_ebitda: parseNumber(apiData.EVToEBITDA),
        beta: parseNumber(apiData.Beta),

        // Stock Metrics (handle fields that start with numbers)
        week_52_high: parseNumber(apiData['52WeekHigh']),
        week_52_low: parseNumber(apiData['52WeekLow']),
        day_50_moving_average: parseNumber(apiData['50DayMovingAverage']),
        day_200_moving_average: parseNumber(apiData['200DayMovingAverage']),
        shares_outstanding: parseNumber(apiData.SharesOutstanding),
        shares_float: parseNumber(apiData.SharesFloat),
        percent_insiders: parseNumber(apiData.PercentInsiders),
        percent_institutions: parseNumber(apiData.PercentInstitutions),

        // Dividend Dates - Updated with parseDate
        dividend_date: parseDate(apiData.DividendDate),
        ex_dividend_date: parseDate(apiData.ExDividendDate),
    };
}