import type { RequestFn } from '../client.js';
import type { PassGenerateRequest, PassGenerateResponse, TemplateResponse } from '../types.js';
/**
 * Pass generation & management.
 *
 * `generateFromTemplate` uses the external API (`/api/v1/*`) and requires an
 * API key (Business/Enterprise tier).
 */
export declare class PassesResource {
    private readonly request;
    constructor(request: RequestFn);
    /**
     * Generate a wallet pass from a custom template. Returns `pass_url`
     * (universal redirect: .pkpass on iOS, Google Wallet on Android).
     */
    generateFromTemplate(body: PassGenerateRequest): Promise<PassGenerateResponse>;
    /** List the merchant's custom templates. */
    listTemplates(): Promise<TemplateResponse[]>;
    /**
     * Revoke a pass: marks it revoked and deactivates its validation token.
     * The pass remains in the customer's wallet but can no longer be redeemed.
     */
    revoke(passHistoryId: number, reason?: string): Promise<void>;
    /** Enable/disable the public universal-redirect URL of a pass. */
    setVisibility(passHistoryId: number, isPublic: boolean): Promise<void>;
}
