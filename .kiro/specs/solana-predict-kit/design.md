# Design — solana-predict-kit

## Overview

Three npm workspaces: one zero-dependency foundation package and two
Vite + React apps. No backend, no database, no paid APIs. Data flows
one way: public DexScreener API → foundation feed parser → app state →
React UI. Paper-trading state lives in React state + localStorage.

## Architecture

```
┌─────────────────────────────────────────────────────────┐
│ apps/launch-odds        apps/launch-radar               │
│  React UI, LMSR trades   React UI, watchlist + alerts   │
│  portfolio, settlement   threshold badges, sorting      │
└──────────────┬──────────────────────┬───────────────────┘
               │  @solana-predict-kit/foundation
               ▼
┌─────────────────────────────────────────────────────────┐
│ packages/foundation/src                                 │
│  types.ts   Launch, Market, Position, Trade, Portfolio  │
│  lmsr.ts    cost(), price(), buy(), sell() — b = 100    │
│  feed.ts    DexScreener parsing + demo feed fallback     │
│  format.ts  fmtUsd, fmtPct, timeLeft, truncateMint      │
└─────────────────────────────────────────────────────────┘
               │ fetch (browser)
               ▼
        DexScreener public API (no key)
```

## Key decisions

- **LMSR, not order book.** An order book needs counterparties; a
  fresh-launch market has none. LMSR always quotes a price, which is
  exactly what a skeleton template needs.
- **Paper trading.** Real money would need a wallet adapter, an on-chain
  program, and escrow — out of scope for a lean template and unsafe for a
  hackathon demo. The math is identical to what an on-chain LMSR would
  run, and the README says so plainly.
- **Client-side only.** Static hosting (any static host) is enough to demo
  and judge the template. No server to deploy, no secrets to leak.
- **Demo feed fallback.** The live API can be rate-limited or unreachable
  from a judge's network. Every app ships 8 seeded launches so the demo
  always works, with a visible "demo data" badge.

## LMSR math

With outstanding shares qYes, qNo and liquidity b:

- cost(q) = b · ln(exp(qYes/b) + exp(qNo/b))
- price(YES) = exp(qYes/b) / (exp(qYes/b) + exp(qNo/b))
- buy cost = cost(q + Δ) − cost(q); winning share pays $1.

## Settlement

On each refresh after `deadlineAt`, unresolved markets resolve:

- `mcap` market: YES if live marketCapUsd ≥ targetUsd, else NO.
- `migrate` market: YES if the token's live `dexId` is a post-migration
  DEX (pumpswap / raydium / orca), else NO.
- If live data is unavailable, the market stays unresolved with reason
  "data unavailable".

## Data model

See `packages/foundation/src/types.ts`. Markets carry `qYes`, `qNo`,
`volumeUsd`, `resolved`, `outcome`, `resolutionReason`, `resolvedAt`.
Positions and trades are plain arrays in the portfolio object.

## Testing

`packages/foundation/test/verify.mjs` runs with plain Node (no test
framework): LMSR invariants (50/50 start, prices sum to 1, buy-then-sell
restores state, cost grows with size), settlement rules, feed parsing,
and demo-feed market creation. Exit code 0 means pass.
