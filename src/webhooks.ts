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

export const DEFAULT_WEBHOOK_SIGNATURE_HEADER = 'x-passloop-signature';
export const DEFAULT_WEBHOOK_TIMESTAMP_HEADER = 'x-passloop-timestamp';

function toHex(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let hex = '';
  for (let i = 0; i < bytes.length; i++) {
    hex += bytes[i].toString(16).padStart(2, '0');
  }
  return hex;
}

function timingSafeEqualString(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

/**
 * Returns `true` when the signature is valid (and the timestamp, if given,
 * is within tolerance). Never throws on bad input — treat exceptions from
 * missing WebCrypto as misconfiguration.
 */
export async function verifyWebhookSignature(options: VerifyWebhookSignatureOptions): Promise<boolean> {
  const { secret, payload, timestamp, toleranceSeconds = 300 } = options;
  const signature = options.signature.replace(/^sha256=/i, '').trim().toLowerCase();
  if (!secret || !signature || !/^[0-9a-f]+$/.test(signature)) {
    return false;
  }

  if (timestamp) {
    const ts = Number(timestamp);
    if (!Number.isFinite(ts)) return false;
    const nowSeconds = Math.floor(Date.now() / 1000);
    // Accept timestamps in seconds or milliseconds.
    const tsSeconds = ts > 1e12 ? Math.floor(ts / 1000) : ts;
    if (Math.abs(nowSeconds - tsSeconds) > toleranceSeconds) return false;
  }

  const encoder = new TextEncoder();
  const key = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign'],
  );

  let signedContent: Uint8Array;
  if (timestamp !== undefined) {
    const body =
      typeof payload === 'string' ? payload : new TextDecoder().decode(payload);
    signedContent = encoder.encode(`${timestamp}.${body}`);
  } else if (typeof payload === 'string') {
    signedContent = encoder.encode(payload);
  } else {
    signedContent = new Uint8Array(payload);
  }

  const digest = await crypto.subtle.sign(
    'HMAC',
    key,
    signedContent as unknown as BufferSource,
  );
  return timingSafeEqualString(toHex(digest), signature);
}
