export type PoliticianHolding = {
  symbol: string;
  name: string;
  shares: number;
  purchasePrice: number;
  currentPrice: number;
  purchaseDate: string;
  transactionType: "Purchase" | "Sale";
  value: number;
  gainLoss: number;
  gainLossPercent: number;
  sector: string;
};

export type PoliticianPortfolio = {
  id: string;
  name: string;
  party: string;
  position: string;
  state: string;
  holdings: PoliticianHolding[];
  stats: {
    totalValue: string;
    totalGainLoss: string;
    gainLossPercent: string;
    numberOfHoldings: number;
    lastTransactionDate: string;
  };
  sectorData: {
    name: string;
    value: number;
    color: string;
  }[];
  recentTransactions: {
    date: string;
    symbol: string;
    name: string;
    type: "Purchase" | "Sale";
    amount: string;
    shares: number;
  }[];
};

// Sample politician portfolios
export const politicianPortfolios: PoliticianPortfolio[] = [
  {
    id: "pelosi",
    name: "Nancy Pelosi",
    party: "Democrat",
    position: "Representative",
    state: "California",
    holdings: [
      {
        symbol: "NVDA",
        name: "NVIDIA Corporation",
        shares: 500,
        purchasePrice: 420.0,
        currentPrice: 495.5,
        purchaseDate: "2023-06-15",
        transactionType: "Purchase",
        value: 247750,
        gainLoss: 37750,
        gainLossPercent: 17.98,
        sector: "Technology",
      },
      {
        symbol: "MSFT",
        name: "Microsoft Corporation",
        shares: 800,
        purchasePrice: 310.0,
        currentPrice: 378.9,
        purchaseDate: "2023-03-22",
        transactionType: "Purchase",
        value: 303120,
        gainLoss: 55120,
        gainLossPercent: 22.23,
        sector: "Technology",
      },
      {
        symbol: "GOOGL",
        name: "Alphabet Inc.",
        shares: 1200,
        purchasePrice: 125.0,
        currentPrice: 140.8,
        purchaseDate: "2023-08-10",
        transactionType: "Purchase",
        value: 168960,
        gainLoss: 18960,
        gainLossPercent: 12.64,
        sector: "Technology",
      },
      {
        symbol: "TSLA",
        name: "Tesla Inc.",
        shares: 600,
        purchasePrice: 245.0,
        currentPrice: 242.8,
        purchaseDate: "2023-09-05",
        transactionType: "Purchase",
        value: 145680,
        gainLoss: -1320,
        gainLossPercent: -0.9,
        sector: "Automotive",
      },
      {
        symbol: "CRM",
        name: "Salesforce Inc.",
        shares: 400,
        purchasePrice: 195.0,
        currentPrice: 265.3,
        purchaseDate: "2023-04-18",
        transactionType: "Purchase",
        value: 106120,
        gainLoss: 28120,
        gainLossPercent: 36.05,
        sector: "Technology",
      },
    ],
    stats: {
      totalValue: "$971,630",
      totalGainLoss: "+$138,630",
      gainLossPercent: "+16.65%",
      numberOfHoldings: 5,
      lastTransactionDate: "2023-09-05",
    },
    sectorData: [
      { name: "Technology", value: 84, color: "#e05090" },
      { name: "Automotive", value: 16, color: "#60b0c0" },
    ],
    recentTransactions: [
      {
        date: "2023-09-05",
        symbol: "TSLA",
        name: "Tesla Inc.",
        type: "Purchase",
        amount: "$147,000",
        shares: 600,
      },
      {
        date: "2023-08-10",
        symbol: "GOOGL",
        name: "Alphabet Inc.",
        type: "Purchase",
        amount: "$150,000",
        shares: 1200,
      },
      {
        date: "2023-06-15",
        symbol: "NVDA",
        name: "NVIDIA Corporation",
        type: "Purchase",
        amount: "$210,000",
        shares: 500,
      },
    ],
  },
  {
    id: "mcconnell",
    name: "Mitch McConnell",
    party: "Republican",
    position: "Senator",
    state: "Kentucky",
    holdings: [
      {
        symbol: "XOM",
        name: "Exxon Mobil Corp",
        shares: 2000,
        purchasePrice: 95.0,
        currentPrice: 104.5,
        purchaseDate: "2023-01-15",
        transactionType: "Purchase",
        value: 209000,
        gainLoss: 19000,
        gainLossPercent: 10.0,
        sector: "Energy",
      },
      {
        symbol: "CVX",
        name: "Chevron Corporation",
        shares: 1500,
        purchasePrice: 155.0,
        currentPrice: 149.8,
        purchaseDate: "2023-02-20",
        transactionType: "Purchase",
        value: 224700,
        gainLoss: -7800,
        gainLossPercent: -3.35,
        sector: "Energy",
      },
      {
        symbol: "BA",
        name: "Boeing Company",
        shares: 800,
        purchasePrice: 185.0,
        currentPrice: 211.3,
        purchaseDate: "2023-05-12",
        transactionType: "Purchase",
        value: 169040,
        gainLoss: 21040,
        gainLossPercent: 14.24,
        sector: "Aerospace",
      },
      {
        symbol: "LMT",
        name: "Lockheed Martin",
        shares: 600,
        purchasePrice: 425.0,
        currentPrice: 458.7,
        purchaseDate: "2023-03-08",
        transactionType: "Purchase",
        value: 275220,
        gainLoss: 20220,
        gainLossPercent: 7.93,
        sector: "Defense",
      },
      {
        symbol: "JPM",
        name: "JPMorgan Chase",
        shares: 1000,
        purchasePrice: 142.0,
        currentPrice: 156.8,
        purchaseDate: "2023-07-25",
        transactionType: "Purchase",
        value: 156800,
        gainLoss: 14800,
        gainLossPercent: 10.42,
        sector: "Financials",
      },
    ],
    stats: {
      totalValue: "$1,034,760",
      totalGainLoss: "+$67,260",
      gainLossPercent: "+6.95%",
      numberOfHoldings: 5,
      lastTransactionDate: "2023-07-25",
    },
    sectorData: [
      { name: "Energy", value: 42, color: "#e05090" },
      { name: "Defense", value: 27, color: "#60b0c0" },
      { name: "Aerospace", value: 16, color: "#f0c060" },
      { name: "Financials", value: 15, color: "#80c0b0" },
    ],
    recentTransactions: [
      {
        date: "2023-07-25",
        symbol: "JPM",
        name: "JPMorgan Chase",
        type: "Purchase",
        amount: "$142,000",
        shares: 1000,
      },
      {
        date: "2023-05-12",
        symbol: "BA",
        name: "Boeing Company",
        type: "Purchase",
        amount: "$148,000",
        shares: 800,
      },
      {
        date: "2023-03-08",
        symbol: "LMT",
        name: "Lockheed Martin",
        type: "Purchase",
        amount: "$255,000",
        shares: 600,
      },
    ],
  },
  {
    id: "ocasio-cortez",
    name: "Alexandria Ocasio-Cortez",
    party: "Democrat",
    position: "Representative",
    state: "New York",
    holdings: [
      {
        symbol: "TSLA",
        name: "Tesla Inc.",
        shares: 400,
        purchasePrice: 185.0,
        currentPrice: 242.8,
        purchaseDate: "2023-02-14",
        transactionType: "Purchase",
        value: 97120,
        gainLoss: 23120,
        gainLossPercent: 31.24,
        sector: "Automotive",
      },
      {
        symbol: "ENPH",
        name: "Enphase Energy",
        shares: 500,
        purchasePrice: 245.0,
        currentPrice: 128.5,
        purchaseDate: "2023-01-10",
        transactionType: "Purchase",
        value: 64250,
        gainLoss: -58250,
        gainLossPercent: -47.55,
        sector: "Clean Energy",
      },
      {
        symbol: "NEE",
        name: "NextEra Energy",
        shares: 800,
        purchasePrice: 78.0,
        currentPrice: 62.4,
        purchaseDate: "2023-06-20",
        transactionType: "Purchase",
        value: 49920,
        gainLoss: -12480,
        gainLossPercent: -20.0,
        sector: "Utilities",
      },
      {
        symbol: "PLUG",
        name: "Plug Power Inc.",
        shares: 1200,
        purchasePrice: 18.5,
        currentPrice: 6.8,
        purchaseDate: "2023-03-15",
        transactionType: "Purchase",
        value: 8160,
        gainLoss: -14040,
        gainLossPercent: -63.24,
        sector: "Clean Energy",
      },
    ],
    stats: {
      totalValue: "$219,450",
      totalGainLoss: "-$61,650",
      gainLossPercent: "-21.93%",
      numberOfHoldings: 4,
      lastTransactionDate: "2023-06-20",
    },
    sectorData: [
      { name: "Automotive", value: 44, color: "#e05090" },
      { name: "Clean Energy", value: 33, color: "#60b0c0" },
      { name: "Utilities", value: 23, color: "#f0c060" },
    ],
    recentTransactions: [
      {
        date: "2023-06-20",
        symbol: "NEE",
        name: "NextEra Energy",
        type: "Purchase",
        amount: "$62,400",
        shares: 800,
      },
      {
        date: "2023-03-15",
        symbol: "PLUG",
        name: "Plug Power Inc.",
        type: "Purchase",
        amount: "$22,200",
        shares: 1200,
      },
      {
        date: "2023-02-14",
        symbol: "TSLA",
        name: "Tesla Inc.",
        type: "Purchase",
        amount: "$74,000",
        shares: 400,
      },
    ],
  },
  {
    id: "cruz",
    name: "Ted Cruz",
    party: "Republican",
    position: "Senator",
    state: "Texas",
    holdings: [
      {
        symbol: "XOM",
        name: "Exxon Mobil Corp",
        shares: 1500,
        purchasePrice: 88.0,
        currentPrice: 104.5,
        purchaseDate: "2023-04-12",
        transactionType: "Purchase",
        value: 156750,
        gainLoss: 24750,
        gainLossPercent: 18.75,
        sector: "Energy",
      },
      {
        symbol: "OXY",
        name: "Occidental Petroleum",
        shares: 2000,
        purchasePrice: 58.0,
        currentPrice: 62.3,
        purchaseDate: "2023-05-18",
        transactionType: "Purchase",
        value: 124600,
        gainLoss: 8600,
        gainLossPercent: 7.41,
        sector: "Energy",
      },
      {
        symbol: "HAL",
        name: "Halliburton Company",
        shares: 1800,
        purchasePrice: 32.5,
        currentPrice: 37.8,
        purchaseDate: "2023-06-22",
        transactionType: "Purchase",
        value: 68040,
        gainLoss: 9540,
        gainLossPercent: 16.31,
        sector: "Energy",
      },
      {
        symbol: "CAT",
        name: "Caterpillar Inc.",
        shares: 500,
        purchasePrice: 245.0,
        currentPrice: 285.4,
        purchaseDate: "2023-07-10",
        transactionType: "Purchase",
        value: 142700,
        gainLoss: 20200,
        gainLossPercent: 16.49,
        sector: "Industrials",
      },
    ],
    stats: {
      totalValue: "$492,090",
      totalGainLoss: "+$63,090",
      gainLossPercent: "+14.71%",
      numberOfHoldings: 4,
      lastTransactionDate: "2023-07-10",
    },
    sectorData: [
      { name: "Energy", value: 71, color: "#e05090" },
      { name: "Industrials", value: 29, color: "#60b0c0" },
    ],
    recentTransactions: [
      {
        date: "2023-07-10",
        symbol: "CAT",
        name: "Caterpillar Inc.",
        type: "Purchase",
        amount: "$122,500",
        shares: 500,
      },
      {
        date: "2023-06-22",
        symbol: "HAL",
        name: "Halliburton Company",
        type: "Purchase",
        amount: "$58,500",
        shares: 1800,
      },
      {
        date: "2023-05-18",
        symbol: "OXY",
        name: "Occidental Petroleum",
        type: "Purchase",
        amount: "$116,000",
        shares: 2000,
      },
    ],
  },
];
