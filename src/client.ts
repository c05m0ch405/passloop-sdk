import { PassLoopApiError, PassLoopAuthError, PassLoopNetworkError } from './errors';
import type { Token } from './types';
import { ValidationResource } from './resources/validation';
import { BusinessResource } from './resources/business';
import { PassesResource } from './resources/passes';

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
  credentials?: { email: string; password: string };
  /** Custom fetch implementation (defaults to global `fetch`). */
  fetchFn?: typeof fetch;
  /** Per-request timeout in milliseconds (default 10 000). */
  timeoutMs?: number;
}

export type QueryParams = Record<string, string | number | boolean | null | undefined>;

export type RequestFn = <T>(
  method: string,
  path: string,
  opts?: { query?: QueryParams; body?: unknown; auth?: 'auto' | 'none' },
) => Promise<T>;

const DEFAULT_BASE_URL = 'https://passloop.dev';
const DEFAULT_TIMEOUT_MS = 10_000;
/** Refresh the JWT this long before its stated expiry. */
const TOKEN_EXPIRY_BUFFER_MS = 60_000;

export class PassLoopClient {
  private readonly baseUrl: string;
  private readonly apiKey?: string;
  private readonly staticBearerToken?: string;
  private readonly credentials?: { email: string; password: string };
  private readonly fetchFn: typeof fetch;
  private readonly timeoutMs: number;

  private cachedToken: { value: string; expiresAt: number } | null = null;
  private pendingLogin: Promise<string> | null = null;

  /** Validation tokens: verify, redeem, resolve, history. */
  readonly validation: ValidationResource;
  /** Loyalty / gift-card business logic: balances, points, stamps, config. */
  readonly business: BusinessResource;
  /** Pass generation & management (external API, templates, revoke). */
  readonly passes: PassesResource;

  constructor(options: PassLoopClientOptions = {}) {
    this.baseUrl = (options.baseUrl ?? DEFAULT_BASE_URL).replace(/\/+$/, '');
    this.apiKey = options.apiKey;
    this.staticBearerToken = options.bearerToken;
    this.credentials = options.credentials;
    this.fetchFn = options.fetchFn ?? ((...args) => fetch(...args));
    this.timeoutMs = options.timeoutMs ?? DEFAULT_TIMEOUT_MS;

    this.validation = new ValidationResource(this.request);
    this.business = new BusinessResource(this.request);
    this.passes = new PassesResource(this.request);
  }

  /** Core request method, bound so it can be handed to resources. */
  private request: RequestFn = async <T>(
    method: string,
    path: string,
    opts: { query?: QueryParams; body?: unknown; auth?: 'auto' | 'none' } = {},
  ): Promise<T> => {
    const url = new URL(`${this.baseUrl}${path}`);
    if (opts.query) {
      for (const key of Object.keys(opts.query)) {
        const value = opts.query[key];
        if (value !== undefined && value !== null) {
          url.searchParams.set(key, String(value));
        }
      }
    }

    const headers: Record<string, string> = {};
    if (opts.body !== undefined) {
      headers['Content-Type'] = 'application/json';
    }

    if (opts.auth !== 'none') {
      const bearer = await this.getBearerToken();
      if (bearer) headers['Authorization'] = `Bearer ${bearer}`;
      if (this.apiKey) headers['X-API-Key'] = this.apiKey;
      if (!bearer && !this.apiKey) {
        throw new PassLoopAuthError(
          0,
          'PassLoopClient: no credentials configured — provide apiKey, bearerToken or credentials.',
        );
      }
    }

    let response: Response;
    try {
      response = await this.fetchFn(url.toString(), {
        method,
        headers,
        body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
        signal: AbortSignal.timeout(this.timeoutMs),
      });
    } catch (err) {
      throw new PassLoopNetworkError(
        `PassLoop request failed: ${method} ${path} (${err instanceof Error ? err.message : String(err)})`,
        err,
      );
    }

    if (response.status === 204) {
      return undefined as T;
    }

    const text = await response.text();
    let data: unknown = undefined;
    if (text) {
      try {
        data = JSON.parse(text);
      } catch {
        data = text;
      }
    }

    if (!response.ok) {
      const message =
        (typeof data === 'object' && data !== null && 'detail' in data
          ? typeof (data as { detail: unknown }).detail === 'string'
            ? ((data as { detail: string }).detail)
            : JSON.stringify((data as { detail: unknown }).detail)
          : undefined) ?? `PassLoop API error ${response.status} on ${method} ${path}`;
      if (response.status === 401 || response.status === 403) {
        throw new PassLoopAuthError(response.status, message, data);
      }
      throw new PassLoopApiError(response.status, message, data);
    }

    return data as T;
  };

  /** Resolve a bearer token: static token, cached login, or fresh login. */
  private async getBearerToken(): Promise<string | undefined> {
    if (this.staticBearerToken) return this.staticBearerToken;
    if (!this.credentials) return undefined;

    if (this.cachedToken && Date.now() < this.cachedToken.expiresAt) {
      return this.cachedToken.value;
    }

    // De-duplicate concurrent logins.
    if (!this.pendingLogin) {
      this.pendingLogin = this.login()
        .then((token) => {
          this.pendingLogin = null;
          return token;
        })
        .catch((err) => {
          this.pendingLogin = null;
          throw err;
        });
    }
    return this.pendingLogin;
  }

  private async login(): Promise<string> {
    const { email, password } = this.credentials!;
    const token = await this.request<Token>('POST', '/api/auth/login', {
      body: { email, password },
      auth: 'none',
    });
    this.cachedToken = {
      value: token.access_token,
      expiresAt: Date.now() + token.expires_in * 1000 - TOKEN_EXPIRY_BUFFER_MS,
    };
    return token.access_token;
  }
}
