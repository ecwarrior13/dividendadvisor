// lib/types/congress.ts
// Types for Congress Members and their stock transactions

// ==========================================
// Database Types (match actual schema)
// ==========================================

export type ChamberType = 'house' | 'senate';
export type PartyCode = 'D' | 'R' | 'I';
export type TransactionType = 'BUY' | 'SELL' | 'HOLD';

export interface CongressMember {
    id: string;
    first_name: string;
    last_name: string;
    display_name: string; // Generated column
    chamber: ChamberType;
    party: PartyCode;
    state: string | null;
    term_start: string;
    term_end: string | null;
    created_at: string;
    updated_at: string;
}

export interface CongressMemberStock {
    id: string;
    member_id: string;
    ticker: string;
    company_name: string | null;
    transaction_type: TransactionType;
    transaction_date: string;
    disclosure_date: string | null;
    amount_min: number | null;
    amount_max: number | null;
    amount_estimated: number | null;
    notes: string | null;
    price: number | null;
    reportingGap: number | null;
    created_at: string;
    updated_at: string;
}

// ==========================================
// UI Types (for components)
// ==========================================

export interface PoliticianListItem {
    id: string;
    name: string;
    party: string;
    chamber: string;
    state: string | null;
}

export interface PoliticianHolding {
    symbol: string;
    name: string;
    shares: number; // Estimated from transactions
    purchasePrice: number;
    currentPrice: number;
    value: number;
    gainLoss: number;
    gainLossPercent: number;
    sector: string;
    lastTransaction: string;
    transactionType: TransactionType;
}

export interface PoliticianTransaction {
    id: string;
    date: string;
    disclosureDate: string | null;
    symbol: string;
    name: string;
    type: TransactionType;
    amount: string; // e.g., "$1,001 - $15,000"
    amountEstimated: number | null;
    reportingGap: number | null;
}

export interface PoliticianSectorAllocation {
    name: string;
    value: number;
    color: string;
}

export interface PoliticianStats {
    totalValue: string;
    totalGainLoss: string;
    gainLossPercent: string;
    numberOfHoldings: number;
    lastTransactionDate: string;
    totalTransactions: number;
    avgReportingGap: number | null;
}

export interface PoliticianPortfolio {
    id: string;
    name: string;
    firstName: string;
    lastName: string;
    party: string;
    partyFull: string;
    chamber: string;
    state: string | null;
    termStart: string;
    termEnd: string | null;
    holdings: PoliticianHolding[];
    recentTransactions: PoliticianTransaction[];
    sectorData: PoliticianSectorAllocation[];
    stats: PoliticianStats;
}

// ==========================================
// Helper Functions
// ==========================================

export function getPartyFullName(code: PartyCode): string {
    switch (code) {
        case 'D': return 'Democrat';
        case 'R': return 'Republican';
        case 'I': return 'Independent';
        default: return code;
    }
}

export function getPartyColor(code: PartyCode): string {
    switch (code) {
        case 'D': return '#3b82f6'; // Blue
        case 'R': return '#ef4444'; // Red
        case 'I': return '#8b5cf6'; // Purple
        default: return '#6b7280'; // Gray
    }
}

export function getChamberFullName(chamber: ChamberType): string {
    switch (chamber) {
        case 'house': return 'House of Representatives';
        case 'senate': return 'Senate';
        default: return chamber;
    }
}

export function formatAmountRange(min: number | null, max: number | null): string {
    if (min === null && max === null) return 'Unknown';
    if (min === null) return `Up to $${max!.toLocaleString()}`;
    if (max === null) return `$${min.toLocaleString()}+`;
    if (min === max) return `$${min.toLocaleString()}`;
    return `$${min.toLocaleString()} - $${max.toLocaleString()}`;
}

// Sector colors for charts
export const SECTOR_COLORS = [
    '#e05090', '#60b0c0', '#f0c060', '#d07090', '#80c0b0',
    '#7c3aed', '#2563eb', '#dc2626', '#16a34a', '#ca8a04',
    '#0891b2', '#be185d',
];