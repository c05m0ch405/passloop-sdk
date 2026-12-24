# passloop-sdk

Standalone npm package: [github.com/c05m0ch405/passloop-sdk](https://github.com/c05m0ch405/passloop-sdk) (local clone often lives at `~/Projects/passloop-sdk` next to site repos).

TypeScript SDK for the [PassLoop](https://passloop.dev) API — create, validate and redeem Apple/Google Wallet passes (coupons, gift cards, loyalty & stamp cards) from your own backend, with checkout-integration helpers included.

- **Zero dependencies** — uses global `fetch` + WebCrypto (Node 18+, edge runtimes)
- **Fully typed** against the PassLoop OpenAPI spec
- **Framework-agnostic checkout helpers** — normalized discounts, Stripe-shaped coupon params, post-payment settlement plans
- **HMAC webhook verification** for inbound scan/redemption callbacks

## Install

**From npm** (when published):

```bash
npm install passloop-sdk
```

**Local checkout** (sibling repo under `~/Projects/`, e.g. palmandbeach):

```json
"dependencies": {
  "passloop-sdk": "file:../passloop-sdk"
}
```

Then `npm install` in the app. The package runs `prepare` → `build` so `dist/` stays up to date.

**From GitHub** (CI / no sibling folder):

```json
"dependencies": {
  "passloop-sdk": "github:c05m0ch405/passloop-sdk#main"
}
```

## Quick start

```ts
import { PassLoopClient } from 'passloop-sdk';

const passloop = new PassLoopClient({
  baseUrl: process.env.PASSLOOP_API_URL,   // default https://passloop.dev
  apiKey: process.env.PASSLOOP_API_KEY,    // X-API-Key — SERVER-SIDE ONLY
  // or: credentials: { email, password }   // JWT login with auto-refresh
});
```

> ⚠️ **Security**: never instantiate the client with `apiKey`/`credentials` in
> browser code. The validation token printed in a pass barcode is a bearer
> credential too — always verify/redeem it on your server.

## Validate & redeem a pass at checkout

```ts
import {
  resolveDiscountFromVerification,
  discountAmountForSubtotal,
  toStripeCouponParams,
  planSettlement,
} from 'passloop-sdk';

// 1) Customer types the code shown on their wallet pass.
const verify = await passloop.validation.verify(code);

// 2) (Gift cards only) fetch the balance to size the discount.
let giftCardBalanceCents: number | undefined;
if ((verify.business_type ?? verify.pass_type) === 'gift_card' && verify.pass_id) {
  const balance = await passloop.business.getBalance(verify.pass_id);
  const euros = balance.current_balance ?? balance.balance ?? 0;
  giftCardBalanceCents = Math.round(euros * 100);
}

// 3) Normalize to a discount decision.
const resolved = resolveDiscountFromVerification(verify, { currency: 'EUR', giftCardBalanceCents });
if (!resolved.valid) throw new Error(resolved.message);

// 4) Apply it — e.g. as a one-time Stripe coupon on a Checkout Session.
const couponParams = toStripeCouponParams(resolved.discount, subtotalCents);
// → { duration: 'once', percent_off: 20 }  |  { duration: 'once', amount_off: 500, currency: 'eur' } | null

// 5) AFTER payment succeeds (your payment webhook): settle, idempotently.
const existing = resolved.passId != null
  ? await passloop.validation.findRedemptionByNote(resolved.passId, `order:${orderId}`)
  : undefined;
if (!existing) {
  const plan = planSettlement({
    discountKind: resolved.discount.kind,
    token: code,
    orderId,
    paidTotalCents,
    appliedDiscountCents: discountAmountForSubtotal(resolved.discount, subtotalCents),
    passId: resolved.passId,
  });
  if (plan.action === 'redeem') await passloop.validation.redeem(plan.request);
  if (plan.action === 'add_purchase') await passloop.business.addPurchase(plan);
}
```

**Why two phases?** Verify when creating the payment session, but *redeem only
after payment is confirmed* — otherwise abandoned checkouts burn coupons. The
`order:{orderId}` note makes webhook retries safe.

## API surface

| Resource | Methods |
| --- | --- |
| `passloop.validation` | `verify`, `redeem`, `resolve`, `generateToken`, `getPassRedemptions`, `history`, `stats`, `deactivateToken`, `findRedemptionByNote` |
| `passloop.business` | `getConfig`, `updateConfig`, `getBalance`, `updateBalance`, `addPurchase`, `addStamp`, `redeemPoints`, `redeemStamps` |
| `passloop.passes` | `generateFromTemplate` (external API, Business tier+), `listTemplates`, `revoke`, `setVisibility` |

## Inbound webhooks

PassLoop can call your endpoint when a pass is scanned/redeemed (set
`webhook_url` + `webhook_secret` on the pass, template or business config).
Verify the HMAC-SHA256 signature before trusting the payload:

```ts
import { verifyWebhookSignature } from 'passloop-sdk';

const ok = await verifyWebhookSignature({
  secret: process.env.PASSLOOP_WEBHOOK_SECRET!,
  payload: rawBody,                          // exact raw body — do not re-serialize
  signature: req.headers['x-passloop-signature'],
  // timestamp: req.headers['x-passloop-timestamp'],  // when your deployment sends it
});
```

## Errors

`PassLoopApiError` (with `.status`/`.detail`), `PassLoopAuthError` (401/403 or
missing credentials) and `PassLoopNetworkError` (DNS/timeout) — all exported.

## Build

```bash
npm run build   # tsc → dist/ (ESM + .d.ts)
```

## Releasing to npm (maintainers)

CI builds on every PR and push to `main`. Publishing is automated when you [publish a GitHub Release](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository#creating-a-release) whose tag matches `version` in `package.json` (e.g. tag `v0.1.0` for `"version": "0.1.0"`).

1. `npm version patch` (or `minor` / `major`) — updates `package.json`, `package-lock.json`, and creates a git tag.
2. `git push && git push --tags`
3. Create the release on GitHub for that tag.

Add an [npm Automation token](https://docs.npmjs.com/creating-and-viewing-access-tokens) as the repository secret `NPM_TOKEN`.
