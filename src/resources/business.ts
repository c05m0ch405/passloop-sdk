import type { RequestFn } from '../client';
import type {
  PassBalance,
  PassBalanceResponse,
  PassBusinessConfig,
  UpdatePassBalanceRequest,
} from '../types';

/**
 * Business logic attached to passes: loyalty points, stamp cards, gift-card
 * balances and reward configuration.
 */
export class BusinessResource {
  constructor(private readonly request: RequestFn) {}

  /** Business configuration (loyalty rules, coupon values…) for a pass. */
  getConfig(passId: number): Promise<PassBusinessConfig> {
    return this.request('GET', `/api/pass-business/${passId}/config`);
  }

  /** Update business configuration for a pass. */
  updateConfig(passId: number, config: PassBusinessConfig): Promise<PassBusinessConfig> {
    return this.request('PUT', `/api/pass-business/${passId}/config`, { body: config });
  }

  /** Current balance / points / stamps for a pass. */
  getBalance(passId: number): Promise<PassBalance> {
    return this.request('GET', `/api/pass-business/${passId}/balance`);
  }

  /** Generic balance update (points/stamps/monetary deltas or purchase amount). */
  updateBalance(body: UpdatePassBalanceRequest): Promise<PassBalanceResponse> {
    return this.request('POST', '/api/pass-business/update-balance', { body });
  }

  /**
   * Record a purchase and award points/stamps according to the pass config.
   * `amount` is the purchase total in the pass currency (e.g. euros).
   */
  addPurchase(params: { passId: number; amount: number; note?: string }): Promise<PassBalanceResponse> {
    return this.request('POST', '/api/pass-business/add-purchase', {
      query: { pass_id: params.passId, amount: params.amount, note: params.note },
    });
  }

  /** Add stamp(s) to a stamp card. */
  addStamp(params: { passId: number; stamps?: number; note?: string }): Promise<PassBalanceResponse> {
    return this.request('POST', '/api/pass-business/add-stamp', {
      query: { pass_id: params.passId, stamps: params.stamps, note: params.note },
    });
  }

  /** Redeem loyalty points for a reward. */
  redeemPoints(params: {
    passId: number;
    points: number;
    note?: string;
    rewardDescription?: string;
  }): Promise<PassBalanceResponse> {
    return this.request('POST', '/api/pass-business/redeem-points', {
      query: {
        pass_id: params.passId,
        points: params.points,
        note: params.note,
        reward_description: params.rewardDescription,
      },
    });
  }

  /** Redeem stamps for a reward. */
  redeemStamps(params: {
    passId: number;
    stamps?: number;
    note?: string;
    rewardDescription?: string;
  }): Promise<PassBalanceResponse> {
    return this.request('POST', '/api/pass-business/redeem-stamps', {
      query: {
        pass_id: params.passId,
        stamps: params.stamps,
        note: params.note,
        reward_description: params.rewardDescription,
      },
    });
  }
}
