import type { RequestFn } from '../client';
import type {
  GenerateTokenRequest,
  GenerateTokenResponse,
  PaginatedRedemptionHistoryResponse,
  RedeemPassRequest,
  RedemptionResponse,
  RedemptionStatsResponse,
  ResolveTokenResponse,
  VerifyTokenResponse,
} from '../types';

/**
 * Validation tokens — the core of pass redemption.
 *
 * A validation token is the value encoded in the pass barcode / QR. It is a
 * bearer credential: treat it like a password in logs and storage.
 */
export class ValidationResource {
  constructor(private readonly request: RequestFn) {}

  /** Create a validation token for a pass (optional expiry / max redemptions). */
  generateToken(body: GenerateTokenRequest): Promise<GenerateTokenResponse> {
    return this.request('POST', '/api/validation/generate-token', { body });
  }

  /**
   * Verify whether a token is valid and redeemable.
   * Always call this server-side before granting any discount.
   */
  verify(token: string): Promise<VerifyTokenResponse> {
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
  redeem(body: RedeemPassRequest): Promise<RedemptionResponse> {
    return this.request('POST', '/api/validation/redeem', { body });
  }

  /** Resolve a wallet object id / serial number to its validation token. */
  resolve(objectId: string): Promise<ResolveTokenResponse> {
    return this.request('GET', `/api/validation/resolve/${encodeURIComponent(objectId)}`);
  }

  /** Redemption history for one pass. */
  getPassRedemptions(passId: number): Promise<RedemptionResponse[]> {
    return this.request('GET', `/api/validation/redemptions/pass/${passId}`);
  }

  /** Recent redemption history across all of the merchant's passes. */
  history(params?: { skip?: number; limit?: number }): Promise<PaginatedRedemptionHistoryResponse> {
    return this.request('GET', '/api/validation/history', {
      query: { skip: params?.skip, limit: params?.limit },
    });
  }

  /** Aggregate redemption statistics. */
  stats(params?: { startDate?: string; endDate?: string }): Promise<RedemptionStatsResponse> {
    return this.request('GET', '/api/validation/stats', {
      query: { start_date: params?.startDate, end_date: params?.endDate },
    });
  }

  /** Deactivate a validation token (e.g. when revoking a pass). */
  deactivateToken(tokenId: number): Promise<void> {
    return this.request('DELETE', `/api/validation/token/${tokenId}`);
  }

  /**
   * Idempotency helper: find a redemption whose `notes` contain the given
   * fragment (e.g. `order:cs_test_123`). Use it before redeeming in webhook
   * handlers, which are delivered at-least-once.
   */
  async findRedemptionByNote(passId: number, noteFragment: string): Promise<RedemptionResponse | undefined> {
    const redemptions = await this.getPassRedemptions(passId);
    return redemptions.find((r) => typeof r.notes === 'string' && r.notes.includes(noteFragment));
  }
}
