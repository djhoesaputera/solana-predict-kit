# Product Steering

## What this is

`solana-predict-kit` is a lean starter template (Skeleton Crew) for building
Solana prediction-market apps. One small foundation, two distinct working
applications built on top of it:

1. **launch-odds** — a YES/NO prediction market on new Solana token launches
   ("Will this token reach $100k market cap within 24h of launch?").
2. **launch-radar** — a launch watchlist: live new launches, market-cap
   tracking, threshold alerts, watchlist and sorting. Monitoring, not trading.

## Who it is for

Builders who want to ship a Solana prediction-market product in a weekend
without wiring up their own market math, data feed, or settlement logic.

## Principles

- **Paper trading only.** No real funds, no wallet signatures, no mainnet
  transactions. The demo is free and safe to click through.
- **Public data only.** Live data comes from the public DexScreener API
  (no key, no account). When the network is unreachable, every app falls
  back to a clearly-labelled demo feed so the demo never shows a blank page.
- **Transparent math.** LMSR pricing is implemented in the open in
  `packages/foundation/src/lmsr.ts` with property checks in
  `packages/foundation/test/verify.mjs`. A price is never a magic number.
- **Lean over complete.** The foundation is ~300 lines. If a feature needs a
  backend, a database, or a paid API, it does not belong in the template.
- **Deterministic settlement.** A market resolves from live market-cap /
  migration data at its deadline, and the resolution reason is logged.
