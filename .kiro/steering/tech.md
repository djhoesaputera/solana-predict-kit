# Tech Steering

## Stack

- TypeScript (strict), Node 20+, npm workspaces.
- React 18 + Vite 5 for both apps. No UI framework, no CSS-in-JS: one
  small `styles.css` per app.
- No backend. No database. State lives in React state + `localStorage`
  (portfolio, watchlist). All data is fetched client-side.
- No paid APIs. DexScreener public endpoints only:
  - `GET https://api.dexscreener.com/token-profiles/latest/v1`
  - `GET https://api.dexscreener.com/latest/dex/search?q=<mint>`

## Conventions

- The foundation package (`@solana-predict-kit/foundation`) is pure
  TypeScript with zero dependencies. It must never import React, Vite, or
  any browser API, so it can be reused in a Node service later.
- Money is always a plain `number` in USD. Shares are plain numbers.
  Format money only at the display edge (`format.ts`).
- Every market has `createdAt`, `deadlineAt`, `resolved`, `outcome`,
  `resolutionReason`. A resolved market never re-settles.
- LMSR liquidity parameter `b = 100` (see `lmsr.ts`). Prices always sum
  to 1. Buying then immediately selling the same shares restores state.
- Errors are visible, never silent: a failed live fetch shows the demo
  feed with a "demo data" badge, never an empty screen.
- All code must pass `npm run check` (tsc --noEmit per package) and
  `npm run verify` (foundation property checks) before commit.

## What NOT to do

- Do not add a wallet adapter, on-chain program, or real-money flow.
- Do not add a dependency that needs an API key.
- Do not copy code from other repos in this workspace; write the
  foundation fresh and keep it small.
