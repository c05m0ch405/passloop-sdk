import type { RequestFn } from '../client.js';
import type { PassBalance, PassBalanceResponse, PassBusinessConfig, UpdatePassBalanceRequest } from '../types.js';
/**
 * Business logic attached to passes: loyalty points, stamp cards, gift-card
 * balances and reward configuration.
 */
export declare class BusinessResource {
    private readonly request;
    constructor(request: RequestFn);
    /** Business configuration (loyalty rules, coupon values…) for a pass. */
    getConfig(passId: number): Promise<PassBusinessConfig>;
    /** Update business configuration for a pass. */
    updateConfig(passId: number, config: PassBusinessConfig): Promise<PassBusinessConfig>;
    /** Current balance / points / stamps for a pass. */
    getBalance(passId: number): Promise<PassBalance>;
    /** Generic balance update (points/stamps/monetary deltas or purchase amount). */
    updateBalance(body: UpdatePassBalanceRequest): Promise<PassBalanceResponse>;
    /**
     * Record a purchase and award points/stamps according to the pass config.
     * `amount` is the purchase total in the pass currency (e.g. euros).
     */
    addPurchase(params: {
        passId: number;
        amount: number;
        note?: string;
    }): Promise<PassBalanceResponse>;
    /** Add stamp(s) to a stamp card. */
    addStamp(params: {
        passId: number;
        stamps?: number;
        note?: string;
    }): Promise<PassBalanceResponse>;
    /** Redeem loyalty points for a reward. */
    redeemPoints(params: {
        passId: number;
        points: number;
        note?: string;
        rewardDescription?: string;
    }): Promise<PassBalanceResponse>;
    /** Redeem stamps for a reward. */
    redeemStamps(params: {
        passId: number;
        stamps?: number;
        note?: string;
        rewardDescription?: string;
    }): Promise<PassBalanceResponse>;
}
