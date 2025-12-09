// API Call Types
export type ApiMode = "test" | "live"

export type ApiCallType =
    | "get-stock-quote"
    | "get-stock-history"
    | "get-market-data"
    | "get-company-info"
    | "get-stock-news"

export interface ApiCall {
    id: string
    name: string
    description: string
    endpoint: string
}

export const API_CALLS: ApiCall[] = [
    {
        id: "get-stock-quote",
        name: "Get Stock Quote",
        description: "Fetch current stock price and basic info",
        endpoint: "/api/stock/quote",
    },
    {
        id: "get-stock-history",
        name: "Get Stock History",
        description: "Fetch historical price data",
        endpoint: "/api/stock/history",
    },
    {
        id: "get-market-data",
        name: "Get Financial Metrics",
        description: "Fetch overall market statistics",
        endpoint: "/api/market/data",
    },
    {
        id: "get-company-info",
        name: "Get Market Cap",
        description: "Fetch detailed company information",
        endpoint: "/api/company/info",
    },
    {
        id: "get-stock-news",
        name: "Get Stock News",
        description: "Fetch latest news for stocks",
        endpoint: "/api/stock/news",
    },
    {
        id: "get-alpha-overview",
        name: "Get Alpha Overview",
        description: "Using Alpha Vantage for Company",
        endpoint: "/api/stocks/ticker",
    },
    {
        id: "get-alpha-balancesheet",
        name: "Get Alpha Balance Sheet",
        description: "Using Alpha Vantage for Balance Sheet",
        endpoint: "/api/stocks/[ticker]",
    },

    {
        id: "get-alpha-income-statement",
        name: "Get Alpha Income statement",
        description: "Using Alpha Vantage for Income Statement",
        endpoint: "/api/stocks/[ticker]",
    },
    {
        id: "get-alpha-earnings",
        name: "Get Alpha Earnings",
        description: "Using Alpha Vantage for Earnings",
        endpoint: "/api/stocks/[ticker]",
    },
    {
        id: "get-alpha-time-series",
        name: "Get Alpha Time Series",
        description: "Using Alpha Vantage for Time Series",
        endpoint: "https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=IBM&apikey=demo",
    },
    {
        id: "get-alpha-cash-flow",
        name: "Get Alpha Cash Flow",
        description: "Using Alpha Vantage for Cash Flow",
        endpoint: "https://www.alphavantage.co/query?function=CASH_FLOW&symbol=IBM&apikey=demo",
    },
    {
        id: "get-alpha-dividends",
        name: "Get Alpha Dividends",
        description: "Using Alpha Vantage for Cash Flow",
        endpoint: "https://www.alphavantage.co/query?function=DIVIDENDS&symbol=IBM&apikey=demo",
    },
    {
        id: "get-formatted-llm",
        name: "Get a formated LLM Call",
        description: "Using stock-data to format to an llm call",
        endpoint: "lib/services/stock-data.ts",
    },
    {
        id: "agent-basic-hedge-fund",
        name: "Agent: Basic Hedge Fund Analyst",
        description:
            "Single AI agent that reviews each ticker and gives a short hedge-fund style note.",
        endpoint: "/api/playground/agent", // for reference only; runner uses selectionId
    },
    {
        id: "agent-cathie-wood",
        name: "Agent: Cathie Wood (Simple)",
        description: "Run the simple Cathie Wood growth-disruption analysis agent.",
        endpoint: "/api/agents/cathie-wood",
    },
    {
        id: "agent-aggressive",
        name: "Agent: Aggressive Growth",
        description: "Run the Aggressive Growth analysis agent.",
        endpoint: "/api/agents/aggressive-agent",
    },
    {
        id: "agent-basic-langchain",
        name: "Agent: Basic Langchain",
        description: "Run Basic analysis agent.",
        endpoint: "/api/agents/basic-agent",
    },
]

// Database Query Types
export type DbQueryType = "agents" | "chat_messages" | "chat_sessions"

export interface DbQuery {
    id: string
    name: string
    description: string
    table: string
    ticker?: string
}

export const DB_QUERIES: DbQuery[] = [
    {
        id: "agents",
        name: "List All Agents",
        description: "Fetch all agents from the database",
        table: "agents",
    },
    {
        id: "add_financial_metrics",
        name: "Add Financial Metrics",
        description: "Finacial Metrics",
        table: "financial_metrics",
    },
    {
        id: "view_financial_metrics",
        name: "View Finacial Metrics",
        description: "Fetch aFinancial Metrics",
        table: "financial_metrics",
    },
    {
        id: "view_company_profile",
        name: "View Company Profile",
        description: "Fetch company profile(s) from the database",
        table: "alph_stock_metadata",
    },
]
