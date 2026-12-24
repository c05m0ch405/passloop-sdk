/**
 * Verification of inbound PassLoop webhooks.
 *
 * PassLoop can call your `webhook_url` when a pass is scanned or redeemed
 * (configured per-pass, per-template or in the business config). Payloads
 * are signed with HMAC-SHA256 using your `webhook_secret`.
 *
 * Uses WebCrypto (`globalThis.crypto.subtle`) — works on Node 18+, edge
 * runtimes and browsers.
 */
export interface VerifyWebhookSignatureOptions {
    /** The webhook secret configured on the pass/template/business config. */
    secret: string;
    /**
     * Raw request body, exactly as received (do NOT re-serialize parsed JSON).
     */
    payload: string | Uint8Array;
    /**
     * Value of the signature header. A `sha256=` prefix is stripped
     * automatically. Configure {@link signatureHeaderName} to match the header
     * your PassLoop deployment sends (default: `x-passloop-signature`).
     */
    signature: string;
    /**
     * Optional timestamp header value. When provided, the signed payload is
     * assumed to be `${timestamp}.${payload}` (Stripe-style) and the timestamp
     * is checked against {@link toleranceSeconds}.
     */
    timestamp?: string;
    /** Allowed clock skew when {@link timestamp} is used (default 300s). */
    toleranceSeconds?: number;
}
export declare const DEFAULT_WEBHOOK_SIGNATURE_HEADER = "x-passloop-signature";
export declare const DEFAULT_WEBHOOK_TIMESTAMP_HEADER = "x-passloop-timestamp";
/**
 * Returns `true` when the signature is valid (and the timestamp, if given,
 * is within tolerance). Never throws on bad input — treat exceptions from
 * missing WebCrypto as misconfiguration.
 */
export declare function verifyWebhookSignature(options: VerifyWebhookSignatureOptions): Promise<boolean>;
