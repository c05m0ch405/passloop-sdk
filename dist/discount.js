function readCouponConfig(verify) {
    const info = (verify.pass_info ?? {});
    const cfg = (info['business_config'] ?? info['businessConfig'] ?? {});
    const type = cfg['coupon_discount_type'] ??
        info['coupon_discount_type'] ??
        info['couponDiscountType'];
    const rawValue = cfg['coupon_discount_value'] ?? info['coupon_discount_value'] ?? info['couponDiscountValue'];
    const value = typeof rawValue === 'number' ? rawValue : rawValue != null ? Number(rawValue) : undefined;
    return { type, value: Number.isFinite(value) ? value : undefined };
}
const LOYALTY_BUSINESS_TYPES = new Set([
    'points_per_currency',
    'stamp_card',
    'tiered_membership',
    'visit_tracker',
]);
/**
 * Convert a `verify` response into a normalized discount decision.
 * Defensive against the free-form shape of `pass_info`.
 */
export function resolveDiscountFromVerification(verify, options = {}) {
    const currency = options.currency ?? 'EUR';
    const businessType = verify.business_type ?? verify.pass_type ?? undefined;
    if (!verify.is_valid || verify.can_redeem === false) {
        return {
            valid: false,
            message: verify.message || 'This pass is not redeemable.',
            passId: verify.pass_id ?? undefined,
            passType: verify.pass_type ?? undefined,
            businessType,
            discount: { kind: 'none', label: '' },
        };
    }
    const base = {
        valid: true,
        message: verify.message || 'Pass is valid.',
        passId: verify.pass_id ?? undefined,
        passType: verify.pass_type ?? undefined,
        businessType,
    };
    // Coupon: explicit business type, or coupon fields present on the pass.
    const coupon = readCouponConfig(verify);
    if (businessType === 'coupon' || (coupon.type && coupon.value != null)) {
        if (coupon.type === 'percentage' && coupon.value != null && coupon.value > 0 && coupon.value <= 100) {
            return {
                ...base,
                discount: {
                    kind: 'percent',
                    percentOff: coupon.value,
                    label: `${coupon.value}% off`,
                },
            };
        }
        if (coupon.type === 'fixed_amount' && coupon.value != null && coupon.value > 0) {
            return {
                ...base,
                discount: {
                    kind: 'amount',
                    amountOffCents: Math.round(coupon.value * 100),
                    currency,
                    label: `${coupon.value} ${currency} off`,
                },
            };
        }
    }
    if (businessType === 'gift_card' || verify.pass_type === 'gift_card') {
        const balanceCents = options.giftCardBalanceCents ?? 0;
        return {
            ...base,
            valid: balanceCents > 0,
            message: balanceCents > 0 ? base.message : 'This gift card has no remaining balance.',
            discount: {
                kind: 'gift_card',
                balanceCents,
                currency,
                label: `Gift card (${(balanceCents / 100).toFixed(2)} ${currency})`,
            },
        };
    }
    if ((businessType != null && LOYALTY_BUSINESS_TYPES.has(businessType)) ||
        verify.pass_type === 'loyalty') {
        return {
            ...base,
            discount: { kind: 'points', label: 'Loyalty pass — rewards accrue with this purchase' },
        };
    }
    return { ...base, discount: { kind: 'none', label: '' } };
}
/**
 * Discount amount in cents for a given merchandise subtotal.
 * Discounts never exceed the subtotal (shipping stays untouched).
 */
export function discountAmountForSubtotal(discount, subtotalCents) {
    switch (discount.kind) {
        case 'percent':
            return Math.min(Math.floor((subtotalCents * discount.percentOff) / 100), subtotalCents);
        case 'amount':
            return Math.min(discount.amountOffCents, subtotalCents);
        case 'gift_card':
            return Math.min(discount.balanceCents, subtotalCents);
        default:
            return 0;
    }
}
/**
 * Build Stripe coupon params for a resolved discount, or `null` when the
 * discount cannot be expressed as a Stripe coupon (loyalty accrual, none,
 * zero amount). Cap `amount_off` at the merchandise subtotal.
 */
export function toStripeCouponParams(discount, subtotalCents) {
    if (discount.kind === 'percent') {
        return { duration: 'once', name: discount.label, percent_off: discount.percentOff };
    }
    if (discount.kind === 'amount' || discount.kind === 'gift_card') {
        const amountOff = discountAmountForSubtotal(discount, subtotalCents);
        if (amountOff <= 0)
            return null;
        return {
            duration: 'once',
            name: discount.label,
            amount_off: amountOff,
            currency: discount.currency.toLowerCase(),
        };
    }
    return null;
}
/**
 * Decide the post-payment action. Settlement must happen only AFTER payment
 * is confirmed (e.g. in your payment webhook), so abandoned checkouts never
 * burn coupons, and should be made idempotent by checking for an existing
 * redemption with the same `order:{orderId}` note first.
 */
export function planSettlement(args) {
    const note = `order:${args.orderId}`;
    const redeemedBy = args.redeemedBy ?? 'online-checkout';
    switch (args.discountKind) {
        case 'percent':
        case 'amount':
            return {
                action: 'redeem',
                request: { token: args.token, redemption_type: 'full', notes: note, redeemed_by: redeemedBy },
            };
        case 'gift_card': {
            const amount = (args.appliedDiscountCents ?? 0) / 100;
            if (amount <= 0)
                return { action: 'none' };
            return {
                action: 'redeem',
                request: {
                    token: args.token,
                    redemption_type: 'balance_deduction',
                    amount,
                    notes: note,
                    redeemed_by: redeemedBy,
                },
            };
        }
        case 'points':
            if (args.passId == null)
                return { action: 'none' };
            return {
                action: 'add_purchase',
                passId: args.passId,
                amount: args.paidTotalCents / 100,
                note,
            };
        default:
            return { action: 'none' };
    }
}
