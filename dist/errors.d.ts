/**
 * Error types thrown by the PassLoop SDK.
 */
export declare class PassLoopApiError extends Error {
    /** HTTP status code returned by the PassLoop API. */
    readonly status: number;
    /** Parsed error body (`detail` field or raw payload), when available. */
    readonly detail: unknown;
    constructor(status: number, message: string, detail?: unknown);
}
/** Thrown on 401/403 responses — credentials missing, invalid or revoked. */
export declare class PassLoopAuthError extends PassLoopApiError {
    constructor(status: number, message: string, detail?: unknown);
}
/** Thrown when the request never reached the API (DNS, timeout, abort…). */
export declare class PassLoopNetworkError extends Error {
    readonly cause: unknown;
    constructor(message: string, cause?: unknown);
}
