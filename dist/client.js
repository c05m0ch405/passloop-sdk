import { PassLoopApiError, PassLoopAuthError, PassLoopNetworkError } from './errors.js';
import { ValidationResource } from './resources/validation.js';
import { BusinessResource } from './resources/business.js';
import { PassesResource } from './resources/passes.js';
const DEFAULT_BASE_URL = 'https://passloop.dev';
const DEFAULT_TIMEOUT_MS = 10_000;
/** Refresh the JWT this long before its stated expiry. */
const TOKEN_EXPIRY_BUFFER_MS = 60_000;
export class PassLoopClient {
    baseUrl;
    apiKey;
    staticBearerToken;
    credentials;
    fetchFn;
    timeoutMs;
    cachedToken = null;
    pendingLogin = null;
    /** Validation tokens: verify, redeem, resolve, history. */
    validation;
    /** Loyalty / gift-card business logic: balances, points, stamps, config. */
    business;
    /** Pass generation & management (external API, templates, revoke). */
    passes;
    constructor(options = {}) {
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
    request = async (method, path, opts = {}) => {
        const url = new URL(`${this.baseUrl}${path}`);
        if (opts.query) {
            for (const key of Object.keys(opts.query)) {
                const value = opts.query[key];
                if (value !== undefined && value !== null) {
                    url.searchParams.set(key, String(value));
                }
            }
        }
        const headers = {};
        if (opts.body !== undefined) {
            headers['Content-Type'] = 'application/json';
        }
        if (opts.auth !== 'none') {
            const bearer = await this.getBearerToken();
            if (bearer)
                headers['Authorization'] = `Bearer ${bearer}`;
            if (this.apiKey)
                headers['X-API-Key'] = this.apiKey;
            if (!bearer && !this.apiKey) {
                throw new PassLoopAuthError(0, 'PassLoopClient: no credentials configured — provide apiKey, bearerToken or credentials.');
            }
        }
        let response;
        try {
            response = await this.fetchFn(url.toString(), {
                method,
                headers,
                body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
                signal: AbortSignal.timeout(this.timeoutMs),
            });
        }
        catch (err) {
            throw new PassLoopNetworkError(`PassLoop request failed: ${method} ${path} (${err instanceof Error ? err.message : String(err)})`, err);
        }
        if (response.status === 204) {
            return undefined;
        }
        const text = await response.text();
        let data = undefined;
        if (text) {
            try {
                data = JSON.parse(text);
            }
            catch {
                data = text;
            }
        }
        if (!response.ok) {
            const message = (typeof data === 'object' && data !== null && 'detail' in data
                ? typeof data.detail === 'string'
                    ? (data.detail)
                    : JSON.stringify(data.detail)
                : undefined) ?? `PassLoop API error ${response.status} on ${method} ${path}`;
            if (response.status === 401 || response.status === 403) {
                throw new PassLoopAuthError(response.status, message, data);
            }
            throw new PassLoopApiError(response.status, message, data);
        }
        return data;
    };
    /** Resolve a bearer token: static token, cached login, or fresh login. */
    async getBearerToken() {
        if (this.staticBearerToken)
            return this.staticBearerToken;
        if (!this.credentials)
            return undefined;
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
    async login() {
        const { email, password } = this.credentials;
        const token = await this.request('POST', '/api/auth/login', {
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
