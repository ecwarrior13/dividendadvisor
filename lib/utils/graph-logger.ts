// lib/utils/graph-logger.ts

//
// 🔹 GENERIC HELPERS
//

/** Simple one-line helper */
export const logLine = (msg: string): string[] => [msg];

//
// 🔹 TOOL HELPERS
//

/** When a tool starts running */
export const logToolStart = (toolName: string, details?: string) => [
    `🛠️ [${toolName}] Starting${details ? `: ${details}` : ""}...`,
];

/** When a tool finishes successfully */
export const logToolSuccess = (toolName: string, details?: string) => [
    `✅ [${toolName}] Success${details ? `: ${details}` : ""}`,
];

/** When a tool throws or fails */
export const logToolError = (toolName: string, error: any, details?: string) => [
    `❌ [${toolName}] Error${details ? ` (${details})` : ""}: ${String(
        error?.message ?? error
    )}`,
];

//
// 🔹 DATABASE HELPERS
//

export const logDbHit = (table: string, details?: string) => [
    `🗄️ [db:${table}] Hit${details ? `: ${details}` : ""}`,
];

export const logDbMiss = (table: string, details?: string) => [
    `📭 [db:${table}] Miss${details ? `: ${details}` : ""}`,
];

export const logDbUpsert = (table: string, details?: string) => [
    `💾 [db:${table}] Upsert${details ? `: ${details}` : ""}`,
];

export const logDbError = (table: string, error: any, details?: string) => [
    `❌ [db:${table}] Error${details ? ` (${details})` : ""}: ${String(
        error?.message ?? error
    )}`,
];

//
// 🔹 NODE HELPERS
//

export const logNodeStart = (nodeName: string) => [
    `🔄 [node:${nodeName}] Starting...`,
];

export const logNodeFinish = (nodeName: string) => [
    `✨ [node:${nodeName}] Finished.`,
];

export const logNodeInfo = (nodeName: string, msg: string) => [
    `💬 [node:${nodeName}] ${msg}`,
];


/* working 
// lib/utils/graph-logger.ts

export function logLine(message: string): string[] {
    return [message];
}

export function logToolStart(toolName: string, symbol: string) {
    return [`🛠️ [${toolName}] Starting for ${symbol}...`];
}

export function logToolSuccess(toolName: string, symbol: string) {
    return [`✅ [${toolName}] Completed for ${symbol}`];
}

export function logToolError(toolName: string, symbol: string, error: any) {
    return [
        `❌ [${toolName}] Failed for ${symbol}`,
        `   Error: ${String(error?.message ?? error)}`,
    ];
}
*/