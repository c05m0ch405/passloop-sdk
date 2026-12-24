/**
 * Framework-agnostic checkout helpers.
 *
 * These functions translate PassLoop verification results into:
 *  - a normalized discount you can show in your UI,
 *  - Stripe-shaped coupon params (plain objects — no stripe dependency),
 *  - a settlement plan describing what to do AFTER payment succeeds.
 *
 * Nothing here talks to the network; compose them with {@link PassLoopClient}.
 */
import type { RedeemPassRequest, VerifyTokenResponse } from './types.js';
export type PassDiscount = {
    kind: 'percent';
    percentOff: number;
    label: string;
} | {
    kind: 'amount';
    amountOffCents: number;
    currency: string;
    label: string;
} | {
    kind: 'gift_card';
    balanceCents: number;
    currency: string;
    label: string;
} | {
    kind: 'points';
    label: string;
} | {
    kind: 'none';
    label: string;
};
export interface ResolvedPass {
    valid: boolean;
    message: string;
    passId?: number;
    passType?: string;
    businessType?: string;
    discount: PassDiscount;
}
export interface ResolveDiscountOptions {
    /** ISO currency code used to label fixed-amount discounts (default EUR). */
    currency?: string;
    /**
     * Current gift-card balance in cents, fetched separately via
     * `client.business.getBalance(passId)`. Required for gift cards to yield a
     * usable discount.
     */
    giftCardBalanceCents?: number;
}
/**
 * Convert a `verify` response into a normalized discount decision.
 * Defensive against the free-form shape of `pass_info`.
 */
export declare function resolveDiscountFromVerification(verify: VerifyTokenResponse, options?: ResolveDiscountOptions): ResolvedPass;
/**
 * Discount amount in cents for a given merchandise subtotal.
 * Discounts never exceed the subtotal (shipping stays untouched).
 */
export declare function discountAmountForSubtotal(discount: PassDiscount, subtotalCents: number): number;
/**
 * Plain-object equivalent of `Stripe.CouponCreateParams` — pass it to
 * `stripe.coupons.create(...)` without this SDK depending on stripe.
 */
export interface StripeCouponParams {
    name?: string;
    duration: 'once';
    percent_off?: number;
    amount_off?: number;
    currency?: string;
}
/**
 * Build Stripe coupon params for a resolved discount, or `null` when the
 * discount cannot be expressed as a Stripe coupon (loyalty accrual, none,
 * zero amount). Cap `amount_off` at the merchandise subtotal.
 */
export declare function toStripeCouponParams(discount: PassDiscount, subtotalCents: number): StripeCouponParams | null;
/**
 * What to do after the payment has succeeded.
 * - `redeem`       → call `client.validation.redeem(plan.request)`
 * - `add_purchase` → call `client.business.addPurchase(...)`
 * - `none`         → nothing to do
 */
export type SettlementPlan = {
    action: 'redeem';
    request: RedeemPassRequest;
} | {
    action: 'add_purchase';
    passId: number;
    amount: number;
    note?: string;
} | {
    action: 'none';
};
export interface PlanSettlementArgs {
    /** `resolved.discount.kind` — or `'percent' | 'amount'` for coupons. */
    discountKind: PassDiscount['kind'];
    /** The validation token used at checkout. */
    token: string;
    /**
     * Your unique order id (e.g. the Stripe Checkout session id). Embedded in
     * notes as `order:{orderId}` for idempotency and audit.
     */
    orderId: string;
    /** Total actually paid, in cents. */
    paidTotalCents: number;
    /** Discount actually applied, in cents (required for gift cards). */
    appliedDiscountCents?: number;
    /** Pass id (required for loyalty accrual). */
    passId?: number;
    redeemedBy?: string;
}
/**
 * Decide the post-payment action. Settlement must happen only AFTER payment
 * is confirmed (e.g. in your payment webhook), so abandoned checkouts never
 * burn coupons, and should be made idempotent by checking for an existing
 * redemption with the same `order:{orderId}` note first.
 */
export declare function planSettlement(args: PlanSettlementArgs): SettlementPlan;
