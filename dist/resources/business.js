/**
 * Business logic attached to passes: loyalty points, stamp cards, gift-card
 * balances and reward configuration.
 */
export class BusinessResource {
    request;
    constructor(request) {
        this.request = request;
    }
    /** Business configuration (loyalty rules, coupon values…) for a pass. */
    getConfig(passId) {
        return this.request('GET', `/api/pass-business/${passId}/config`);
    }
    /** Update business configuration for a pass. */
    updateConfig(passId, config) {
        return this.request('PUT', `/api/pass-business/${passId}/config`, { body: config });
    }
    /** Current balance / points / stamps for a pass. */
    getBalance(passId) {
        return this.request('GET', `/api/pass-business/${passId}/balance`);
    }
    /** Generic balance update (points/stamps/monetary deltas or purchase amount). */
    updateBalance(body) {
        return this.request('POST', '/api/pass-business/update-balance', { body });
    }
    /**
     * Record a purchase and award points/stamps according to the pass config.
     * `amount` is the purchase total in the pass currency (e.g. euros).
     */
    addPurchase(params) {
        return this.request('POST', '/api/pass-business/add-purchase', {
            query: { pass_id: params.passId, amount: params.amount, note: params.note },
        });
    }
    /** Add stamp(s) to a stamp card. */
    addStamp(params) {
        return this.request('POST', '/api/pass-business/add-stamp', {
            query: { pass_id: params.passId, stamps: params.stamps, note: params.note },
        });
    }
    /** Redeem loyalty points for a reward. */
    redeemPoints(params) {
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
    redeemStamps(params) {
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
