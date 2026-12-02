# Requirements — solana-predict-kit (Skeleton Crew)

## Introduction

A lean starter template for Solana prediction-market apps: one foundation
package plus two distinct working applications (a YES/NO prediction market
and a launch watchlist). Everything runs client-side with public data and
paper trading only.

## Glossary

- **Launch**: a newly listed Solana token, with mint, symbol, launch time,
  live price and market cap.
- **Market**: a YES/NO question about one launch with a deadline and an
  LMSR price.
- **Share**: one unit of YES or NO. A winning share pays $1 at settlement.
- **Paper trading**: virtual USDC ($10,000 starting balance). No real funds.

## Requirements

### Requirement 1 — Live launch feed

**User Story:** As a trader, I want to see newly launched Solana tokens
with live prices, so I can spot opportunities early.

#### Acceptance Criteria

1. WHEN the app loads, THE Foundation SHALL fetch the latest Solana token
   profiles from the public DexScreener API.
2. WHEN the live fetch fails or returns no Solana launches, THE App SHALL
   show a clearly-labelled demo feed instead of an empty screen.
3. WHEN a launch is displayed, THE App SHALL show its symbol, name, mint
   (truncated), launch time, live price and market cap.

### Requirement 2 — LMSR market pricing

**User Story:** As a trader, I want YES/NO prices that move fairly with
demand, so I can trust the market.

#### Acceptance Criteria

1. WHEN a market is created, THE Foundation SHALL price YES and NO at 0.50
   each.
2. WHEN shares are bought, THE Foundation SHALL recompute prices with the
   LMSR cost function with liquidity parameter b = 100.
3. THE Foundation SHALL guarantee YES price + NO price = 1 at all times.
4. WHEN the same shares are bought and immediately sold, THE Foundation
   SHALL restore the exact prior state.

### Requirement 3 — Paper trading (launch-odds)

**User Story:** As a user, I want to buy and sell YES/NO shares with
virtual money, so I can test predictions without risk.

#### Acceptance Criteria

1. WHEN a user buys shares, THE App SHALL deduct the exact LMSR cost from
   the virtual balance and record the position.
2. WHEN a user sells shares, THE App SHALL credit the exact LMSR proceeds
   and reduce the position.
3. WHEN the balance is insufficient for a buy, THE App SHALL refuse the
   trade and explain why.
4. THE App SHALL show portfolio value, open positions, trade history and
   a leaderboard of paper traders (seeded demo traders).

### Requirement 4 — Settlement (launch-odds)

**User Story:** As a user, I want markets to resolve automatically from
real data, so results are not decided by an admin.

#### Acceptance Criteria

1. WHEN a market's deadline passes, THE App SHALL resolve it from live
   data: YES if the market-cap target was reached (or migration happened),
   otherwise NO.
2. WHEN a market resolves, THE App SHALL pay $1 per winning share,
   record the resolution reason, and never re-settle it.
3. IF live data is unavailable at settlement time, THE App SHALL mark the
   market "unresolved — data unavailable" instead of guessing.

### Requirement 5 — Launch radar (launch-radar)

**User Story:** As a trader, I want to watch launches and get alerted when
one crosses a market-cap threshold, so I never miss a runner.

#### Acceptance Criteria

1. WHEN the app loads, THE App SHALL list live launches sorted by market
   cap, newest first as a secondary sort.
2. WHEN a user adds a launch to the watchlist, THE App SHALL persist it in
   localStorage across reloads.
3. WHEN a watched launch crosses a user-set threshold ($100k / $500k /
   $1M), THE App SHALL show an alert badge on that row.
4. THE App SHALL offer no trading UI: it is a monitoring tool, distinct
   from launch-odds.

### Requirement 6 — Two apps, one foundation

**User Story:** As a template user, I want proof the foundation is
reusable, so I trust it for my own app.

#### Acceptance Criteria

1. THE Repository SHALL contain two separate app folders
   (`apps/launch-odds`, `apps/launch-radar`) plus the foundation package.
2. THE Foundation SHALL have zero runtime dependencies and zero imports
   from either app.
3. BOTH apps SHALL import market math, feed parsing and formatting only
   from `@solana-predict-kit/foundation`.

### Requirement 7 — Verification

**User Story:** As a template user, I want to know the template works
before I build on it.

#### Acceptance Criteria

1. WHEN `npm run verify` is executed, THE Foundation SHALL run property
   checks (LMSR invariants, settlement rules, feed parsing) and exit 0.
2. WHEN `npm run build` is executed, BOTH apps SHALL build cleanly with
   `tsc` and Vite.
3. WHEN `npm run check` is executed, THE Repository SHALL typecheck with
   no errors.
