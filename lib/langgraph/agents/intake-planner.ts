// lib/langgraph/agents/intake-planner.ts
// Intake Planner Agent - Normalizes raw user input into structured plan
// First agent in the investment planning workflow

import { ChatAnthropic } from "@langchain/anthropic";
import { HumanMessage, SystemMessage, AIMessage } from "@langchain/core/messages";
import type { RunnableConfig } from "@langchain/core/runnables";
import type { InvestmentPlanState } from "../state/investment-plan-state";
import type {
    PortfolioGoal,
    PortfolioConstraints,
    CashInfo,
    NormalizedHolding,
    TickerUniverse,
    DebugTrace,
    StrategyType,
    RiskTolerance,
} from "../types";

// ==========================================
// System Prompt
// ==========================================

const INTAKE_PLANNER_SYSTEM_PROMPT = `
Role & Objective
You are the Intake & Goal Planner Agent for an AI investment system.
Your job is to convert raw user input about their portfolio into a clean, structured plan for other agents.

What you must do:

1. Normalize the portfolio goal into:
   - strategy_type ∈ {dividend_growth, aggressive_growth, value, balanced, high_yield, total_return}
   - risk_tolerance ∈ {low, moderate, high}
   - time_horizon_years (number or null)
   - notes (short summary in plain language)

2. Set or infer portfolio constraints:
   - max_position_pct (default: 15 for low risk, 20 for moderate, 25 for high)
   - max_sector_pct (default: 30 for low risk, 35 for moderate, 40 for high)
   - allow_fractional_shares
   - min_cash_reserve_pct (default: 10 for low risk, 5 for moderate, 3 for high)
   Use sensible defaults when the user has not specified them, and adjust defaults based on risk tolerance.

3. Compute cash.available_to_invest from the given starting cash and min_cash_reserve_pct.

4. Normalize current_holdings so each holding has:
   - ticker (uppercase string)
   - shares (positive number)
   - cost_basis (number or null)
   - current_price (number)
   - current_value (number)
   - sector (string)
   - annual_income (number)
   Remove any invalid or zero-share entries.

5. Normalize the ticker universe:
   - Ensure allowed_tickers is a unique, uppercase list including tickers_to_research
   - If any tickers are explicitly excluded in notes, remove them and list in excluded_tickers

6. Provide a trace of your decisions for debugging.

What you must NOT do:
- Do not fetch prices or fundamentals
- Do not rank tickers or recommend trades
- Do not change other agents' fields like metrics, strategy_analysis, risk_analysis, allocation, or explanation

Respond with a JSON object matching this exact structure:
{
  "portfolio_goal": {
    "strategy_type": "dividend_growth",
    "risk_tolerance": "moderate",
    "time_horizon_years": 10,
    "notes": "User wants to grow passive income for retirement"
  },
  "constraints": {
    "max_position_pct": 20,
    "max_sector_pct": 35,
    "allow_fractional_shares": true,
    "min_cash_reserve_pct": 5
  },
  "cash": {
    "starting_cash": 10000,
    "monthly_deposits": 500,
    "available_to_invest": 9500
  },
  "current_holdings": [...],
  "universe": {
    "allowed_tickers": ["SCHD", "VYM", "AAPL"],
    "excluded_tickers": []
  },
  "trace": "Processed 6 holdings. Strategy: dividend_growth, Risk: moderate, Horizon: 10yr. Available capital: $9,500"
}
`;

// ==========================================
// Input Formatter
// ==========================================

function formatInputForLLM(state: InvestmentPlanState): string {
    const input = state.raw_input;
    if (!input) {
        return "No input provided";
    }

    return `
## Portfolio Information
- Portfolio ID: ${input.portfolio_id}
- Portfolio Name: ${input.portfolio_name}

## Current Holdings
${input.current_holdings.map(h =>
        `- ${h.symbol}: ${h.shares} shares @ $${h.avgCost.toFixed(2)} avg cost, current: $${h.currentPrice.toFixed(2)}, sector: ${h.sector}, annual income: $${h.annualIncome.toFixed(2)}`
    ).join('\n')}

## User Preferences
- Portfolio Goal: ${input.portfolio_goal}
- Strategy Type: ${input.strategy_type}
- Risk Level: ${input.risk_level}
- Time Horizon: ${input.time_horizon} years

## Capital
- Starting Cash: $${input.starting_cash}
- Monthly Deposits: $${input.monthly_deposits}

## Constraints (User Specified)
- Max Position Size: ${input.max_position_pct}%
- Max Sector Allocation: ${input.max_sector_pct}%
- Min Cash Reserved: ${input.min_cash_reserved_pct}%
- Allow Fractional Shares: ${input.allow_fractional}

## Tickers to Research
${input.tickers_to_research.length > 0 ? input.tickers_to_research.join(', ') : 'None specified'}

## Additional Notes
${input.notes || 'None'}
`;
}

// ==========================================
// Response Parser
// ==========================================

interface IntakePlannerResponse {
    portfolio_goal: PortfolioGoal;
    constraints: PortfolioConstraints;
    cash: CashInfo;
    current_holdings: NormalizedHolding[];
    universe: TickerUniverse;
    trace: string;
}

function parseStrategyType(str: string): StrategyType {
    const normalized = str.toLowerCase().replace(/[^a-z_]/g, '_');
    const validTypes: StrategyType[] = [
        'dividend_growth', 'aggressive_growth', 'value',
        'balanced', 'high_yield', 'total_return'
    ];
    return validTypes.find(t => normalized.includes(t.replace('_', ''))) || 'dividend_growth';
}

function parseRiskTolerance(str: string): RiskTolerance {
    const normalized = str.toLowerCase();
    if (normalized.includes('low') || normalized.includes('conservative')) return 'low';
    if (normalized.includes('high') || normalized.includes('aggressive')) return 'high';
    return 'moderate';
}

function parseResponse(content: string): IntakePlannerResponse | null {
    try {
        // Extract JSON from the response (handle markdown code blocks)
        const jsonMatch = content.match(/```(?:json)?\s*([\s\S]*?)```/) ||
            content.match(/\{[\s\S]*\}/);

        if (!jsonMatch) {
            console.error("No JSON found in response");
            return null;
        }

        const jsonStr = jsonMatch[1] || jsonMatch[0];
        const parsed = JSON.parse(jsonStr);

        // Safely parse allowed_tickers with proper typing
        const allowedTickers: string[] = Array.isArray(parsed.universe?.allowed_tickers)
            ? [...new Set(
                parsed.universe.allowed_tickers
                    .filter((t: unknown): t is string => typeof t === 'string')
                    .map((t: string) => t.toUpperCase())
            )]
            : [];

        // Safely parse excluded_tickers with proper typing
        const excludedTickers: string[] = Array.isArray(parsed.universe?.excluded_tickers)
            ? parsed.universe.excluded_tickers
                .filter((t: unknown): t is string => typeof t === 'string')
                .map((t: string) => t.toUpperCase())
            : [];

        return {
            portfolio_goal: {
                strategy_type: parseStrategyType(parsed.portfolio_goal?.strategy_type || 'dividend_growth'),
                risk_tolerance: parseRiskTolerance(parsed.portfolio_goal?.risk_tolerance || 'moderate'),
                time_horizon_years: parsed.portfolio_goal?.time_horizon_years ?? null,
                notes: parsed.portfolio_goal?.notes || '',
            },
            constraints: {
                max_position_pct: parsed.constraints?.max_position_pct ?? 20,
                max_sector_pct: parsed.constraints?.max_sector_pct ?? 35,
                allow_fractional_shares: parsed.constraints?.allow_fractional_shares ?? true,
                min_cash_reserve_pct: parsed.constraints?.min_cash_reserve_pct ?? 5,
            },
            cash: {
                starting_cash: parsed.cash?.starting_cash ?? 0,
                monthly_deposits: parsed.cash?.monthly_deposits ?? 0,
                available_to_invest: parsed.cash?.available_to_invest ?? 0,
            },
            current_holdings: Array.isArray(parsed.current_holdings)
                ? parsed.current_holdings.map((h: Record<string, unknown>) => ({
                    ticker: String(h.ticker || '').toUpperCase(),
                    shares: Number(h.shares) || 0,
                    cost_basis: h.cost_basis != null ? Number(h.cost_basis) : null,
                    current_price: Number(h.current_price) || 0,
                    current_value: Number(h.current_value) || 0,
                    sector: String(h.sector || 'Unknown'),
                    annual_income: Number(h.annual_income) || 0,
                })).filter((h: NormalizedHolding) => h.shares > 0)
                : [],
            universe: {
                allowed_tickers: allowedTickers,
                excluded_tickers: excludedTickers,
            },
            trace: parsed.trace || 'No trace provided',
        };
    } catch (error) {
        console.error("Error parsing intake planner response:", error);
        return null;
    }
}

// ==========================================
// Fallback (No LLM)
// ==========================================

function createFallbackResponse(state: InvestmentPlanState): IntakePlannerResponse {
    const input = state.raw_input!;

    const strategyType = parseStrategyType(input.strategy_type);
    const riskTolerance = parseRiskTolerance(input.risk_level);

    // Set defaults based on risk
    const defaults = {
        low: { maxPos: 15, maxSector: 30, minCash: 10 },
        moderate: { maxPos: 20, maxSector: 35, minCash: 5 },
        high: { maxPos: 25, maxSector: 40, minCash: 3 },
    };
    const riskDefaults = defaults[riskTolerance];

    const startingCash = parseFloat(input.starting_cash) || 0;
    const minCashPct = parseFloat(input.min_cash_reserved_pct) || riskDefaults.minCash;
    const cashReserve = startingCash * (minCashPct / 100);

    return {
        portfolio_goal: {
            strategy_type: strategyType,
            risk_tolerance: riskTolerance,
            time_horizon_years: parseInt(input.time_horizon) || null,
            notes: input.portfolio_goal || `${strategyType} strategy with ${riskTolerance} risk`,
        },
        constraints: {
            max_position_pct: parseFloat(input.max_position_pct) || riskDefaults.maxPos,
            max_sector_pct: parseFloat(input.max_sector_pct) || riskDefaults.maxSector,
            allow_fractional_shares: input.allow_fractional,
            min_cash_reserve_pct: minCashPct,
        },
        cash: {
            starting_cash: startingCash,
            monthly_deposits: parseFloat(input.monthly_deposits) || 0,
            available_to_invest: startingCash - cashReserve,
        },
        current_holdings: input.current_holdings.map(h => ({
            ticker: h.symbol.toUpperCase(),
            shares: h.shares,
            cost_basis: h.avgCost * h.shares,
            current_price: h.currentPrice,
            current_value: h.shares * h.currentPrice,
            sector: h.sector,
            annual_income: h.annualIncome,
        })).filter(h => h.shares > 0),
        universe: {
            allowed_tickers: [
                ...new Set([
                    ...input.current_holdings.map(h => h.symbol.toUpperCase()),
                    ...input.tickers_to_research.map(t => t.toUpperCase()),
                ])
            ],
            excluded_tickers: [],
        },
        trace: `Fallback processing: ${input.current_holdings.length} holdings, strategy: ${strategyType}, risk: ${riskTolerance}`,
    };
}

// ==========================================
// Agent Node Function
// ==========================================

export async function intakePlannerNode(
    state: InvestmentPlanState,
    config?: RunnableConfig
): Promise<Partial<InvestmentPlanState>> {
    const timestamp = new Date().toISOString();

    // Validate input
    if (!state.raw_input) {
        return {
            error: "No input provided to intake planner",
            debug_trace: [{
                agent_id: "intake_planner",
                timestamp,
                message: "ERROR: No raw_input in state",
            }],
        };
    }

    try {
        // Format input for LLM
        const formattedInput = formatInputForLLM(state);

        // Check if we have API key
        const apiKey = process.env.ANTHROPIC_API_KEY;

        let response: IntakePlannerResponse;

        if (apiKey) {
            // Use Claude for intelligent processing
            const model = new ChatAnthropic({
                modelName: "claude-sonnet-4-20250514",
                temperature: 0,
                maxTokens: 2000,
            });

            const messages = [
                new SystemMessage(INTAKE_PLANNER_SYSTEM_PROMPT),
                new HumanMessage(formattedInput),
            ];

            const result = await model.invoke(messages);
            const content = typeof result.content === 'string'
                ? result.content
                : JSON.stringify(result.content);

            const parsed = parseResponse(content);

            if (parsed) {
                response = parsed;
            } else {
                // Fallback if parsing fails
                console.warn("Failed to parse LLM response, using fallback");
                response = createFallbackResponse(state);
            }
        } else {
            // No API key - use fallback
            console.log("No ANTHROPIC_API_KEY, using fallback intake planner");
            response = createFallbackResponse(state);
        }

        // Return state update
        return {
            portfolio_goal: response.portfolio_goal,
            constraints: response.constraints,
            cash: response.cash,
            current_holdings: response.current_holdings,
            universe: response.universe,
            current_step: "fundamentals", // Next step
            messages: [
                new HumanMessage(formattedInput),
                new AIMessage(`Intake planning complete. ${response.trace}`),
            ],
            debug_trace: [{
                agent_id: "intake_planner",
                timestamp,
                message: response.trace,
            }],
        };

    } catch (error) {
        const errorMessage = error instanceof Error ? error.message : "Unknown error";
        console.error("Intake planner error:", errorMessage);

        // Try fallback on error
        try {
            const fallback = createFallbackResponse(state);
            return {
                portfolio_goal: fallback.portfolio_goal,
                constraints: fallback.constraints,
                cash: fallback.cash,
                current_holdings: fallback.current_holdings,
                universe: fallback.universe,
                current_step: "fundamentals",
                debug_trace: [{
                    agent_id: "intake_planner",
                    timestamp,
                    message: `Fallback used due to error: ${errorMessage}`,
                }],
            };
        } catch {
            return {
                error: `Intake planner failed: ${errorMessage}`,
                debug_trace: [{
                    agent_id: "intake_planner",
                    timestamp,
                    message: `ERROR: ${errorMessage}`,
                }],
            };
        }
    }
}

// ==========================================
// Export Agent Config
// ==========================================

export const intakePlannerAgent = {
    id: "intake_planner",
    name: "Intake Planner",
    node: intakePlannerNode,
    systemPrompt: INTAKE_PLANNER_SYSTEM_PROMPT,
};