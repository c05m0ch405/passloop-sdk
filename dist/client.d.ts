import { ValidationResource } from './resources/validation.js';
import { BusinessResource } from './resources/business.js';
import { PassesResource } from './resources/passes.js';
export interface PassLoopClientOptions {
    /**
     * Base URL of the PassLoop deployment, e.g. `https://passloop.dev`.
     * No trailing slash required.
     */
    baseUrl?: string;
    /**
     * API key created via the PassLoop dashboard (`POST /api/api-keys`).
     * Sent as `X-API-Key`. Required for the external API (`/api/v1/*`) and
     * accepted by the validation endpoints. **Server-side only — never ship
     * this to a browser.**
     */
    apiKey?: string;
    /**
     * Pre-obtained JWT (from `POST /api/auth/login`). Sent as
     * `Authorization: Bearer …`. Use this OR `credentials`, not both.
     */
    bearerToken?: string;
    /**
     * Merchant email/password. The SDK logs in lazily on the first request and
     * caches/refreshes the JWT automatically.
     */
    credentials?: {
        email: string;
        password: string;
    };
    /** Custom fetch implementation (defaults to global `fetch`). */
    fetchFn?: typeof fetch;
    /** Per-request timeout in milliseconds (default 10 000). */
    timeoutMs?: number;
}
export type QueryParams = Record<string, string | number | boolean | null | undefined>;
export type RequestFn = <T>(method: string, path: string, opts?: {
    query?: QueryParams;
    body?: unknown;
    auth?: 'auto' | 'none';
}) => Promise<T>;
export declare class PassLoopClient {
    private readonly baseUrl;
    private readonly apiKey?;
    private readonly staticBearerToken?;
    private readonly credentials?;
    private readonly fetchFn;
    private readonly timeoutMs;
    private cachedToken;
    private pendingLogin;
    /** Validation tokens: verify, redeem, resolve, history. */
    readonly validation: ValidationResource;
    /** Loyalty / gift-card business logic: balances, points, stamps, config. */
    readonly business: BusinessResource;
    /** Pass generation & management (external API, templates, revoke). */
    readonly passes: PassesResource;
    constructor(options?: PassLoopClientOptions);
    /** Core request method, bound so it can be handed to resources. */
    private request;
    /** Resolve a bearer token: static token, cached login, or fresh login. */
    private getBearerToken;
    private login;
}
