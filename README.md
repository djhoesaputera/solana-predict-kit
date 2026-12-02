# solana-predict-kit 🎃

A lean starter template for building Solana prediction-market apps with
Kiro — built for **Kiroween 2026** (Devpost), category **Skeleton Crew**.

One small foundation, two distinct working applications built on it:

| App | Folder | What it does |
| --- | --- | --- |
| **LaunchOdds** | `apps/launch-odds` | YES/NO prediction market on new Solana token launches ("Will this token reach $100k market cap within 24h?"), LMSR pricing, paper trading with $10,000 virtual USDC, automatic settlement from live data. |
| **LaunchRadar** | `apps/launch-radar` | Launch watchlist: live new launches sorted by market cap, persistent watchlist, threshold alerts ($100k / $500k / $1M). Monitoring only — no trading. |

## Why this exists

Traders already bet on fresh Solana launches by buying the coin itself.
This template turns that bet into a real market: transparent LMSR prices,
automatic settlement, and a second app proving the same foundation powers
a completely different product. Everything is paper trading — no real
money, no wallet signatures, no paid APIs.

## Hackathon

- **Event:** Kiroween 2026 — https://kiroween.devpost.com
- **Category:** Skeleton Crew (Best Skeleton Crew: $5,000; overall 1st: $30,000)
- **Deadline:** Fri 4 Dec 2026, 2:00 PM PT (Sat 5 Dec 06:00 WITA)
- **Rules compliance:**
  - New project, built during the submission period (30 Oct – 4 Dec 2026).
  - Uses Kiro (CLI, free tier) — see [KIRO-USAGE.md](KIRO-USAGE.md).
  - `.kiro/` directory at the repo root with specs, hooks, steering and
    agents — it is intentionally **not** gitignored.
  - Two separate app folders (`apps/launch-odds`, `apps/launch-radar`).
  - MIT licensed, public GitHub repo (parent publishes it).

## Quick start

```bash
npm install
npm run verify   # foundation property checks + e2e trade loop
npm run check    # typecheck all workspaces
npm run build    # production builds of both apps
npm run dev:odds   # LaunchOdds on http://localhost:5173
npm run dev:radar  # LaunchRadar on http://localhost:5174
```

Or serve a built app statically: `npx vite preview --workspace=apps/launch-odds`
(or any static host for `apps/launch-odds/dist`).

## Structure

```
.kiro/                  # specs, steering, hooks, agents, MCP settings
packages/foundation/    # @solana-predict-kit/foundation — zero dependencies
  src/                  # types.ts, lmsr.ts, feed.ts, format.ts
  test/                 # verify.mts (22 property checks) + e2e.mts (trade loop)
apps/launch-odds/       # prediction market (Vite + React + TS)
apps/launch-radar/      # launch watchlist (Vite + React + TS)
```

## How it works

- **Data:** public DexScreener API, no key. When the network is
  unreachable, both apps fall back to a clearly-labelled demo feed of 8
  seeded launches so the demo never shows a blank page.
- **Pricing:** LMSR with liquidity `b = 100`. A winning share pays $1.
  Prices always sum to 1; buying then selling the same shares restores
  the exact prior state (proven in `npm run verify`).
- **Settlement:** past-due markets resolve from live data — market-cap
  target reached, or migration to PumpSwap/Raydium. If live data is
  unavailable the market stays unresolved instead of guessing.
- **Money:** virtual USDC only, starting balance $10,000, persisted in
  localStorage. No wallet, no transactions, no mainnet.

## Demo walkthrough (for the <3 min video)

1. **0:00–0:20** — LaunchOdds home: live/demo badge, launch list, two
   markets per launch (market-cap + migration), prices at 50/50.
2. **0:20–1:00** — Buy 10 YES on "WITCH reaches $100k": price ticks up,
   balance drops by the exact LMSR cost, position appears in the portfolio.
3. **1:00–1:40** — Sell half back, then "Resolve past-due markets":
   settlement log shows the outcome and reason; winners get $1/share.
4. **1:40–2:20** — Switch to LaunchRadar: same launches sorted by market
   cap, star WITCH to watch, set a $100k alert, badge fires when crossed.
5. **2:20–2:50** — Show the code: one foundation, two apps; run
   `npm run verify` — 22 checks + e2e trade loop, all green.

## Known limits

- Paper trading only — there is no on-chain program or escrow yet. The
  LMSR math is identical to what an on-chain program would run.
- Settlement keys off DexScreener's public API; a token migrating to a
  DEX reported under an unexpected `dexId` would stay unresolved rather
  than mis-resolve.
- Live launches come from DexScreener token profiles; market caps are
  enriched per-pair on load and may be 0 for very fresh tokens.

## License

MIT — see [LICENSE](LICENSE).
