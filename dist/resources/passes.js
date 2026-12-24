/**
 * Pass generation & management.
 *
 * `generateFromTemplate` uses the external API (`/api/v1/*`) and requires an
 * API key (Business/Enterprise tier).
 */
export class PassesResource {
    request;
    constructor(request) {
        this.request = request;
    }
    /**
     * Generate a wallet pass from a custom template. Returns `pass_url`
     * (universal redirect: .pkpass on iOS, Google Wallet on Android).
     */
    generateFromTemplate(body) {
        return this.request('POST', '/api/v1/passes', { body });
    }
    /** List the merchant's custom templates. */
    listTemplates() {
        return this.request('GET', '/api/templates');
    }
    /**
     * Revoke a pass: marks it revoked and deactivates its validation token.
     * The pass remains in the customer's wallet but can no longer be redeemed.
     */
    revoke(passHistoryId, reason) {
        return this.request('POST', `/api/pass/${passHistoryId}/revoke`, { query: { reason } });
    }
    /** Enable/disable the public universal-redirect URL of a pass. */
    setVisibility(passHistoryId, isPublic) {
        return this.request('PATCH', `/api/pass/${passHistoryId}/visibility`, {
            query: { is_public: isPublic },
        });
    }
}
