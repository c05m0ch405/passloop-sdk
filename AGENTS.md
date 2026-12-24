# Agent Instructions

* Standalone **TypeScript npm package** for the [PassLoop](https://passloop.dev) HTTP API — wallet passes, validation/redemption, loyalty & gift cards, plus **framework-agnostic checkout helpers** (`discount.ts`) and **webhook signature verification** (`webhooks.ts`).
* **Zero runtime dependencies** — use global `fetch` and Web Crypto (`Node >= 18`, edge runtimes). Do not add production dependencies unless there is no reasonable alternative.
* **Never read/write/analyze `node_modules/`.**
* **Ignore all files/paths matched by `.gitignore`; `.gitignore` is authoritative.**
* Work in **`src/`** only. **`dist/` is generated** — do not hand-edit it. After source changes run `npm run build` (`tsc` then `scripts/fix-dist-imports.mjs`, which adds `.js` extensions for published Node ESM).
* Preserve **ESM** (`"type": "module"`), the public **`exports`** map, and the **`PassLoopClient`** resource layout (`validation`, `business`, `passes`).
* **Source imports** stay extensionless (bundler-style). The post-build step rewrites relative imports in `dist/`; do not add `.js` suffixes in `src/` unless the project convention changes.
* **Security**: `apiKey`, `credentials`, and webhook secrets are **server-side only**. Examples and JSDoc must never encourage exposing them in browsers or `NEXT_PUBLIC_*` env vars.
* Map API behavior to PassLoop’s real endpoints and payloads; keep **types** in `types.ts` accurate. Prefer extending existing error classes (`PassLoopApiError`, `PassLoopAuthError`, `PassLoopNetworkError`) over ad-hoc throws.
* Checkout helpers should remain **optional and generic** (verify before pay, settle after confirmed payment, idempotent `order:{id}` notes) — no coupling to Next.js, Stripe, or a specific storefront unless explicitly requested.
* Understand existing code before changing it; make the **smallest safe change**. Do not refactor unrelated modules.
* Validate with `npm run build` when practical. Update `README.md` when the public API or install story changes.