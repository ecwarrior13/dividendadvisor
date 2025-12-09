export type Holding = {
    symbol: string
    name: string
    shares: number
    avgCost: number
    currentPrice: number
    dividend: number
    yield: number
    annualIncome: number
    nextPayout: string
    frequency: string
    sector: string
}

export type IncomeDataPoint = {
    month: string
    income: number
}

export type SectorDataPoint = {
    name: string
    value: number
    color: string
}

export type DividendEvent = {
    date: number
    symbol: string
    amount: number
    type: "payment" | "ex-dividend"
}

export type UpcomingPayout = {
    symbol: string
    name: string
    amount: number
    date: string
    shares: number
}

export type MonthlyTotal = {
    month: string
    amount: number
}

export type Portfolio = {
    id: string
    name: string
    holdings: Holding[]
    incomeData: IncomeDataPoint[]
    sectorData: SectorDataPoint[]
    dividendEvents: DividendEvent[]
    upcomingPayouts: UpcomingPayout[]
    monthlyTotals: MonthlyTotal[]
    stats: {
        annualIncome: string
        portfolioValue: string
        avgYield: string
        nextPayoutAmount: string
        nextPayoutDate: string
    }
}

// Sample portfolios
export const portfolios: Portfolio[] = [
    {
        id: "growth",
        name: "Growth Portfolio",
        holdings: [
            {
                symbol: "AAPL",
                name: "Apple Inc.",
                shares: 50,
                avgCost: 145.0,
                currentPrice: 189.5,
                dividend: 0.96,
                yield: 0.51,
                annualIncome: 48.0,
                nextPayout: "Nov 16",
                frequency: "Quarterly",
                sector: "Technology",
            },
            {
                symbol: "JNJ",
                name: "Johnson & Johnson",
                shares: 30,
                avgCost: 162.0,
                currentPrice: 156.8,
                dividend: 4.76,
                yield: 3.04,
                annualIncome: 142.8,
                nextPayout: "Dec 5",
                frequency: "Quarterly",
                sector: "Healthcare",
            },
            {
                symbol: "O",
                name: "Realty Income Corp",
                shares: 100,
                avgCost: 58.0,
                currentPrice: 54.2,
                dividend: 3.08,
                yield: 5.68,
                annualIncome: 308.0,
                nextPayout: "Dec 15",
                frequency: "Monthly",
                sector: "Real Estate",
            },
            {
                symbol: "KO",
                name: "Coca-Cola Company",
                shares: 75,
                avgCost: 55.0,
                currentPrice: 59.8,
                dividend: 1.84,
                yield: 3.08,
                annualIncome: 138.0,
                nextPayout: "Dec 15",
                frequency: "Quarterly",
                sector: "Consumer",
            },
            {
                symbol: "XOM",
                name: "Exxon Mobil Corp",
                shares: 40,
                avgCost: 85.0,
                currentPrice: 104.5,
                dividend: 3.8,
                yield: 3.64,
                annualIncome: 152.0,
                nextPayout: "Dec 11",
                frequency: "Quarterly",
                sector: "Energy",
            },
            {
                symbol: "SCHD",
                name: "Schwab US Dividend ETF",
                shares: 120,
                avgCost: 72.0,
                currentPrice: 78.4,
                dividend: 2.68,
                yield: 3.42,
                annualIncome: 321.6,
                nextPayout: "Dec 20",
                frequency: "Quarterly",
                sector: "ETF",
            },
        ],
        incomeData: [
            { month: "Jan", income: 245 },
            { month: "Feb", income: 312 },
            { month: "Mar", income: 478 },
            { month: "Apr", income: 289 },
            { month: "May", income: 356 },
            { month: "Jun", income: 523 },
            { month: "Jul", income: 298 },
            { month: "Aug", income: 412 },
            { month: "Sep", income: 567 },
            { month: "Oct", income: 334 },
            { month: "Nov", income: 489 },
            { month: "Dec", income: 612 },
        ],
        sectorData: [
            { name: "Technology", value: 35, color: "#e05090" },
            { name: "Healthcare", value: 20, color: "#60b0c0" },
            { name: "Financials", value: 18, color: "#f0c060" },
            { name: "Energy", value: 15, color: "#d07090" },
            { name: "Consumer", value: 12, color: "#80c0b0" },
        ],
        dividendEvents: [
            { date: 5, symbol: "JNJ", amount: 35.7, type: "payment" },
            { date: 8, symbol: "MSFT", amount: 18.6, type: "ex-dividend" },
            { date: 11, symbol: "XOM", amount: 38.0, type: "payment" },
            { date: 15, symbol: "O", amount: 25.67, type: "payment" },
            { date: 15, symbol: "KO", amount: 34.5, type: "payment" },
            { date: 16, symbol: "AAPL", amount: 12.0, type: "ex-dividend" },
            { date: 20, symbol: "SCHD", amount: 80.4, type: "payment" },
            { date: 22, symbol: "VZ", amount: 41.25, type: "ex-dividend" },
            { date: 28, symbol: "PG", amount: 28.35, type: "payment" },
        ],
        upcomingPayouts: [
            { symbol: "JNJ", name: "Johnson & Johnson", amount: 35.7, date: "Dec 5", shares: 30 },
            { symbol: "XOM", name: "Exxon Mobil", amount: 38.0, date: "Dec 11", shares: 40 },
            { symbol: "O", name: "Realty Income", amount: 25.67, date: "Dec 15", shares: 100 },
            { symbol: "KO", name: "Coca-Cola", amount: 34.5, date: "Dec 15", shares: 75 },
            { symbol: "SCHD", name: "Schwab Dividend ETF", amount: 80.4, date: "Dec 20", shares: 120 },
        ],
        monthlyTotals: [
            { month: "Jan", amount: 245 },
            { month: "Feb", amount: 312 },
            { month: "Mar", amount: 478 },
            { month: "Apr", amount: 289 },
            { month: "May", amount: 356 },
            { month: "Jun", amount: 523 },
            { month: "Jul", amount: 298 },
            { month: "Aug", amount: 412 },
            { month: "Sep", amount: 567 },
            { month: "Oct", amount: 334 },
            { month: "Nov", amount: 489 },
            { month: "Dec", amount: 612 },
        ],
        stats: {
            annualIncome: "$4,915",
            portfolioValue: "$127,450",
            avgYield: "3.86%",
            nextPayoutAmount: "$156",
            nextPayoutDate: "Dec 15",
        },
    },
    {
        id: "conservative",
        name: "Conservative Income",
        holdings: [
            {
                symbol: "VZ",
                name: "Verizon Communications",
                shares: 150,
                avgCost: 42.5,
                currentPrice: 38.2,
                dividend: 2.66,
                yield: 6.96,
                annualIncome: 399.0,
                nextPayout: "Nov 1",
                frequency: "Quarterly",
                sector: "Telecom",
            },
            {
                symbol: "T",
                name: "AT&T Inc.",
                shares: 200,
                avgCost: 18.5,
                currentPrice: 19.8,
                dividend: 1.11,
                yield: 5.61,
                annualIncome: 222.0,
                nextPayout: "Nov 8",
                frequency: "Quarterly",
                sector: "Telecom",
            },
            {
                symbol: "PFE",
                name: "Pfizer Inc.",
                shares: 100,
                avgCost: 45.0,
                currentPrice: 29.2,
                dividend: 1.68,
                yield: 5.75,
                annualIncome: 168.0,
                nextPayout: "Dec 1",
                frequency: "Quarterly",
                sector: "Healthcare",
            },
            {
                symbol: "MO",
                name: "Altria Group",
                shares: 80,
                avgCost: 43.0,
                currentPrice: 48.5,
                dividend: 3.76,
                yield: 7.75,
                annualIncome: 300.8,
                nextPayout: "Jan 10",
                frequency: "Quarterly",
                sector: "Consumer",
            },
        ],
        incomeData: [
            { month: "Jan", income: 315 },
            { month: "Feb", income: 285 },
            { month: "Mar", income: 302 },
            { month: "Apr", income: 315 },
            { month: "May", income: 285 },
            { month: "Jun", income: 302 },
            { month: "Jul", income: 315 },
            { month: "Aug", income: 285 },
            { month: "Sep", income: 302 },
            { month: "Oct", income: 315 },
            { month: "Nov", income: 285 },
            { month: "Dec", income: 302 },
        ],
        sectorData: [
            { name: "Telecom", value: 50, color: "#e05090" },
            { name: "Healthcare", value: 25, color: "#60b0c0" },
            { name: "Consumer", value: 25, color: "#f0c060" },
        ],
        dividendEvents: [
            { date: 1, symbol: "PFE", amount: 42.0, type: "payment" },
            { date: 1, symbol: "VZ", amount: 99.75, type: "payment" },
            { date: 8, symbol: "T", amount: 55.5, type: "payment" },
            { date: 15, symbol: "PFE", amount: 8.4, type: "ex-dividend" },
        ],
        upcomingPayouts: [
            { symbol: "VZ", name: "Verizon", amount: 99.75, date: "Nov 1", shares: 150 },
            { symbol: "T", name: "AT&T", amount: 55.5, date: "Nov 8", shares: 200 },
            { symbol: "PFE", name: "Pfizer", amount: 42.0, date: "Dec 1", shares: 100 },
            { symbol: "MO", name: "Altria", amount: 75.2, date: "Jan 10", shares: 80 },
        ],
        monthlyTotals: [
            { month: "Jan", amount: 315 },
            { month: "Feb", amount: 285 },
            { month: "Mar", amount: 302 },
            { month: "Apr", amount: 315 },
            { month: "May", amount: 285 },
            { month: "Jun", amount: 302 },
            { month: "Jul", amount: 315 },
            { month: "Aug", amount: 285 },
            { month: "Sep", amount: 302 },
            { month: "Oct", amount: 315 },
            { month: "Nov", amount: 285 },
            { month: "Dec", amount: 302 },
        ],
        stats: {
            annualIncome: "$3,608",
            portfolioValue: "$54,820",
            avgYield: "6.58%",
            nextPayoutAmount: "$99.75",
            nextPayoutDate: "Nov 1",
        },
    },
    {
        id: "high-yield",
        name: "High Yield REIT",
        holdings: [
            {
                symbol: "O",
                name: "Realty Income Corp",
                shares: 250,
                avgCost: 58.0,
                currentPrice: 54.2,
                dividend: 3.08,
                yield: 5.68,
                annualIncome: 770.0,
                nextPayout: "Dec 15",
                frequency: "Monthly",
                sector: "Real Estate",
            },
            {
                symbol: "STAG",
                name: "Stag Industrial",
                shares: 180,
                avgCost: 35.0,
                currentPrice: 37.8,
                dividend: 1.46,
                yield: 3.86,
                annualIncome: 262.8,
                nextPayout: "Dec 31",
                frequency: "Monthly",
                sector: "Real Estate",
            },
            {
                symbol: "AGNC",
                name: "AGNC Investment Corp",
                shares: 400,
                avgCost: 10.5,
                currentPrice: 9.8,
                dividend: 1.44,
                yield: 14.69,
                annualIncome: 576.0,
                nextPayout: "Dec 9",
                frequency: "Monthly",
                sector: "Real Estate",
            },
        ],
        incomeData: [
            { month: "Jan", income: 134 },
            { month: "Feb", income: 134 },
            { month: "Mar", income: 134 },
            { month: "Apr", income: 134 },
            { month: "May", income: 134 },
            { month: "Jun", income: 134 },
            { month: "Jul", income: 134 },
            { month: "Aug", income: 134 },
            { month: "Sep", income: 134 },
            { month: "Oct", income: 134 },
            { month: "Nov", income: 134 },
            { month: "Dec", income: 134 },
        ],
        sectorData: [{ name: "Real Estate", value: 100, color: "#e05090" }],
        dividendEvents: [
            { date: 9, symbol: "AGNC", amount: 48.0, type: "payment" },
            { date: 15, symbol: "O", amount: 64.17, type: "payment" },
            { date: 31, symbol: "STAG", amount: 21.9, type: "payment" },
        ],
        upcomingPayouts: [
            { symbol: "AGNC", name: "AGNC Investment", amount: 48.0, date: "Dec 9", shares: 400 },
            { symbol: "O", name: "Realty Income", amount: 64.17, date: "Dec 15", shares: 250 },
            { symbol: "STAG", name: "Stag Industrial", amount: 21.9, date: "Dec 31", shares: 180 },
        ],
        monthlyTotals: [
            { month: "Jan", amount: 134 },
            { month: "Feb", amount: 134 },
            { month: "Mar", amount: 134 },
            { month: "Apr", amount: 134 },
            { month: "May", amount: 134 },
            { month: "Jun", amount: 134 },
            { month: "Jul", amount: 134 },
            { month: "Aug", amount: 134 },
            { month: "Sep", amount: 134 },
            { month: "Oct", amount: 134 },
            { month: "Nov", amount: 134 },
            { month: "Dec", amount: 134 },
        ],
        stats: {
            annualIncome: "$1,609",
            portfolioValue: "$20,940",
            avgYield: "7.68%",
            nextPayoutAmount: "$48",
            nextPayoutDate: "Dec 9",
        },
    },
]
