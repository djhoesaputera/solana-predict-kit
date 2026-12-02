# Kiro Session 1 — Foundation Review

**Scope:** `packages/foundation/src/lmsr.ts` and `feed.ts` vs `requirements.md`. `npm run verify` exit 0, 22 unit checks + full e2e loop passed.

## Matches spec

- **Req 2 (LMSR pricing):** `priceYes`/`priceNo` use the correct softmax formula; `priceNo = 1 − priceYes` guarantees the sum-to-1 invariant. `b = 100` via `LMSR_B` constant. `buyCost`/`sellProceeds` are symmetric (verify: "buy then sell restores state").
- **Req 2.1 (50/50 at creation):** `createMarket` initialises `qYes = qNo = 0`; at equal shares the softmax gives exactly 0.5 each (verified).
- **Req 1.1/1.2 (live feed + fallback):** `fetchLiveLaunches` returns `{ live: false }` on any fetch error or empty result; `demoLaunches` supplies 8 clearly-labelled (`source: 'demo'`) launches.
- **Req 4.2 (resolution fields):** `createMarket` sets `resolved`, `outcome`, `resolutionReason`, `resolvedAt` as required by the spec.
- **Req 6.2 (zero deps):** Foundation imports only Node built-ins; no external packages.
- **Req 7.1 (verify exits 0):** Confirmed.

## Discrepancies

- **Req 1.3 (price & market cap in feed):** `fetchLiveLaunches` sets `marketCapUsd: 0` and `priceUsd: 0` for all live launches. The DexScreener profiles endpoint does not return price/mcap data, so live launches always show zero until a secondary pair-search call enriches them. The spec requires the app to show live price and market cap; this enrichment step is not implemented in `feed.ts` and is not noted as a known gap anywhere in the codebase.
- **`symbol` derivation is fragile:** The live-feed parser uses `p.description?.split(' ')[0]` as the token symbol. DexScreener profiles do not expose a symbol field, so this heuristic often produces a word from the description rather than the ticker.
