/**
 * Error types thrown by the PassLoop SDK.
 */

export class PassLoopApiError extends Error {
  /** HTTP status code returned by the PassLoop API. */
  readonly status: number;
  /** Parsed error body (`detail` field or raw payload), when available. */
  readonly detail: unknown;

  constructor(status: number, message: string, detail?: unknown) {
    super(message);
    this.name = 'PassLoopApiError';
    this.status = status;
    this.detail = detail;
  }
}

/** Thrown on 401/403 responses — credentials missing, invalid or revoked. */
export class PassLoopAuthError extends PassLoopApiError {
  constructor(status: number, message: string, detail?: unknown) {
    super(status, message, detail);
    this.name = 'PassLoopAuthError';
  }
}

/** Thrown when the request never reached the API (DNS, timeout, abort…). */
export class PassLoopNetworkError extends Error {
  readonly cause: unknown;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = 'PassLoopNetworkError';
    this.cause = cause;
  }
}
