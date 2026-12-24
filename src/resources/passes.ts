import type { RequestFn } from '../client';
import type { PassGenerateRequest, PassGenerateResponse, TemplateResponse } from '../types';

/**
 * Pass generation & management.
 *
 * `generateFromTemplate` uses the external API (`/api/v1/*`) and requires an
 * API key (Business/Enterprise tier).
 */
export class PassesResource {
  constructor(private readonly request: RequestFn) {}

  /**
   * Generate a wallet pass from a custom template. Returns `pass_url`
   * (universal redirect: .pkpass on iOS, Google Wallet on Android).
   */
  generateFromTemplate(body: PassGenerateRequest): Promise<PassGenerateResponse> {
    return this.request('POST', '/api/v1/passes', { body });
  }

  /** List the merchant's custom templates. */
  listTemplates(): Promise<TemplateResponse[]> {
    return this.request('GET', '/api/templates');
  }

  /**
   * Revoke a pass: marks it revoked and deactivates its validation token.
   * The pass remains in the customer's wallet but can no longer be redeemed.
   */
  revoke(passHistoryId: number, reason?: string): Promise<void> {
    return this.request('POST', `/api/pass/${passHistoryId}/revoke`, { query: { reason } });
  }

  /** Enable/disable the public universal-redirect URL of a pass. */
  setVisibility(passHistoryId: number, isPublic: boolean): Promise<void> {
    return this.request('PATCH', `/api/pass/${passHistoryId}/visibility`, {
      query: { is_public: isPublic },
    });
  }
}
