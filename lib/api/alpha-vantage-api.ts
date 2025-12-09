import type { ApiMode } from "@/lib/types/api";


export class AlphaVantageClient {
    private apiKey?: string;
    private baseUrl = 'https://www.alphavantage.co/query';



    constructor() {
        this.apiKey = process.env.ALPHA_VANTAGE_API_KEY;



        if (!this.apiKey) {
            // No API key present; live mode will throw, test mode will use demo key
            console.log("Alpha Vantage API key not set; using demo in test mode");
        }
    }

    async getCompanyOverview(symbol: string, mode: ApiMode = "test") {


        const liveUrl = `${this.baseUrl}?function=OVERVIEW&symbol=${encodeURIComponent(symbol)}&apikey=${this.apiKey}`;
        const testUrl = `${this.baseUrl}?function=OVERVIEW&symbol=IBM&apikey=demo`;

        if (mode === "live" && !this.apiKey) {
            throw new Error("ALPHA_VANTAGE_API_KEY is required for live mode");
        }

        const url = mode === "live" ? liveUrl : testUrl;
        console.log("using this url", url);
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Alpha Vantage API error: ${response.status}`);
        }

        return response.json();
    }

    async getBalanceSheet(symbol: string, mode: ApiMode = "test") {


        const liveUrl = `${this.baseUrl}?function=BALANCE_SHEET&symbol=${encodeURIComponent(symbol)}&apikey=${this.apiKey}`;
        const testUrl = `${this.baseUrl}?function=BALANCE_SHEET&symbol=IBM&apikey=demo`;

        if (mode === "live" && !this.apiKey) {
            throw new Error("ALPHA_VANTAGE_API_KEY is required for live mode");
        }

        const url = mode === "live" ? liveUrl : testUrl;
        console.log("using this url", url);
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Alpha Vantage API error: ${response.status}`);
        }

        return response.json();
    }

    async getEarnings(symbol: string, mode: ApiMode = "test") {


        const liveUrl = `${this.baseUrl}?function=EARNINGS&symbol=${encodeURIComponent(symbol)}&apikey=${this.apiKey}`;
        const testUrl = `${this.baseUrl}?function=EARNINGS&symbol=IBM&apikey=demo`;

        if (mode === "live" && !this.apiKey) {
            throw new Error("ALPHA_VANTAGE_API_KEY is required for live mode");
        }

        const url = mode === "live" ? liveUrl : testUrl;
        console.log("using this url", url);
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Alpha Vantage API error: ${response.status}`);
        }

        return response.json();
    }

    async getIncomeStatement(symbol: string, mode: ApiMode = "test") {


        const liveUrl = `${this.baseUrl}?function=INCOME_STATEMENT&symbol=${encodeURIComponent(symbol)}&apikey=${this.apiKey}`;
        const testUrl = `${this.baseUrl}?function=INCOME_STATEMENT&symbol=IBM&apikey=demo`;

        if (mode === "live" && !this.apiKey) {
            throw new Error("ALPHA_VANTAGE_API_KEY is required for live mode");
        }

        const url = mode === "live" ? liveUrl : testUrl;
        console.log("using this url", url);
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Alpha Vantage API error: ${response.status}`);
        }

        return response.json();
    }

    async getTimeSeriesDaily(symbol: string, mode: ApiMode = "test") {


        const liveUrl = `${this.baseUrl}?function=TIME_SERIES_DAILY&symbol=${encodeURIComponent(symbol)}&apikey=${this.apiKey}`;
        //ToDo - add size
        //const fullTimeSeriesUrl = `${this.baseUrl}?function=TIME_SERIES_DAILY&symbol=${encodeURIComponent(symbol)}&outputsize=full&apikey=${this.apiKey}`;
        const testUrl = `${this.baseUrl}?function=TIME_SERIES_DAILY&symbol=IBM&apikey=demo`;

        if (mode === "live" && !this.apiKey) {
            throw new Error("ALPHA_VANTAGE_API_KEY is required for live mode");
        }

        const url = mode === "live" ? liveUrl : testUrl;
        console.log("using this url", url);
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Alpha Vantage API error: ${response.status}`);
        }

        return response.json();
    }

    async getCashFlow(symbol: string, mode: ApiMode = "test") {


        const liveUrl = `${this.baseUrl}?function=CASH_FLOW&symbol=${encodeURIComponent(symbol)}&apikey=${this.apiKey}`;
        const testUrl = `${this.baseUrl}?function=CASH_FLOW&symbol=IBM&apikey=demo`;

        if (mode === "live" && !this.apiKey) {
            throw new Error("ALPHA_VANTAGE_API_KEY is required for live mode");
        }

        const url = mode === "live" ? liveUrl : testUrl;
        console.log("using this url", url);
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Alpha Vantage API error: ${response.status}`);
        }

        return response.json();
    }

    async getDividends(symbol: string, mode: ApiMode = "test") {


        const liveUrl = `${this.baseUrl}?function=DIVIDENDS&symbol=${encodeURIComponent(symbol)}&apikey=${this.apiKey}`;
        const testUrl = `${this.baseUrl}?function=DIVIDENDS&symbol=IBM&apikey=demo`;

        if (mode === "live" && !this.apiKey) {
            throw new Error("ALPHA_VANTAGE_API_KEY is required for live mode");
        }

        const url = mode === "live" ? liveUrl : testUrl;
        console.log("using this url", url);
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error(`Alpha Vantage API error: ${response.status}`);
        }

        return response.json();
    }

}
