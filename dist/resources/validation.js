/**
 * Validation tokens — the core of pass redemption.
 *
 * A validation token is the value encoded in the pass barcode / QR. It is a
 * bearer credential: treat it like a password in logs and storage.
 */
export class ValidationResource {
    request;
    constructor(request) {
        this.request = request;
    }
    /** Create a validation token for a pass (optional expiry / max redemptions). */
    generateToken(body) {
        return this.request('POST', '/api/validation/generate-token', { body });
    }
    /**
     * Verify whether a token is valid and redeemable.
     * Always call this server-side before granting any discount.
     */
    verify(token) {
        return this.request('GET', `/api/validation/verify/${encodeURIComponent(token)}`);
    }
    /**
     * Redeem a pass. Records the redemption event and updates counters.
     * For monetary gift cards use `redemption_type: 'balance_deduction'` with
     * an `amount`; for single-use coupons use `redemption_type: 'full'`.
     *
     * Tip: pass a deterministic `notes` value such as `order:{orderId}` so you
     * can make redemption idempotent with {@link findRedemptionByNote}.
     */
    redeem(body) {
        return this.request('POST', '/api/validation/redeem', { body });
    }
    /** Resolve a wallet object id / serial number to its validation token. */
    resolve(objectId) {
        return this.request('GET', `/api/validation/resolve/${encodeURIComponent(objectId)}`);
    }
    /** Redemption history for one pass. */
    getPassRedemptions(passId) {
        return this.request('GET', `/api/validation/redemptions/pass/${passId}`);
    }
    /** Recent redemption history across all of the merchant's passes. */
    history(params) {
        return this.request('GET', '/api/validation/history', {
            query: { skip: params?.skip, limit: params?.limit },
        });
    }
    /** Aggregate redemption statistics. */
    stats(params) {
        return this.request('GET', '/api/validation/stats', {
            query: { start_date: params?.startDate, end_date: params?.endDate },
        });
    }
    /** Deactivate a validation token (e.g. when revoking a pass). */
    deactivateToken(tokenId) {
        return this.request('DELETE', `/api/validation/token/${tokenId}`);
    }
    /**
     * Idempotency helper: find a redemption whose `notes` contain the given
     * fragment (e.g. `order:cs_test_123`). Use it before redeeming in webhook
     * handlers, which are delivered at-least-once.
     */
    async findRedemptionByNote(passId, noteFragment) {
        const redemptions = await this.getPassRedemptions(passId);
        return redemptions.find((r) => typeof r.notes === 'string' && r.notes.includes(noteFragment));
    }
}
