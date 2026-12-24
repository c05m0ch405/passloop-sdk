/**
 * Error types thrown by the PassLoop SDK.
 */
export class PassLoopApiError extends Error {
    /** HTTP status code returned by the PassLoop API. */
    status;
    /** Parsed error body (`detail` field or raw payload), when available. */
    detail;
    constructor(status, message, detail) {
        super(message);
        this.name = 'PassLoopApiError';
        this.status = status;
        this.detail = detail;
    }
}
/** Thrown on 401/403 responses — credentials missing, invalid or revoked. */
export class PassLoopAuthError extends PassLoopApiError {
    constructor(status, message, detail) {
        super(status, message, detail);
        this.name = 'PassLoopAuthError';
    }
}
/** Thrown when the request never reached the API (DNS, timeout, abort…). */
export class PassLoopNetworkError extends Error {
    cause;
    constructor(message, cause) {
        super(message);
        this.name = 'PassLoopNetworkError';
        this.cause = cause;
    }
}
