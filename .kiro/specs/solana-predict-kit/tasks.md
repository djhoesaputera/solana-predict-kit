# Tasks — solana-predict-kit

- [x] 1. Scaffold the repo: npm workspaces, `.kiro/` steering + spec,
      LICENSE, README, `.gitignore` (must NOT ignore `.kiro`).
- [x] 2. Implement `packages/foundation`:
  - [x] 2.1 `types.ts` — Launch, Market, Position, Trade, Portfolio.
  - [x] 2.2 `lmsr.ts` — cost, price, buy, sell (b = 100).
  - [x] 2.3 `feed.ts` — DexScreener parsing + seeded demo feed.
  - [x] 2.4 `format.ts` — money, percent, time, mint truncation.
  - [x] 2.5 `test/verify.mjs` — property checks, exit 0 on pass.
- [x] 3. Implement `apps/launch-odds` (prediction market):
  - [x] 3.1 Live launch feed with demo fallback and "demo data" badge.
  - [x] 3.2 Auto-create two YES/NO markets per launch (mcap + migrate).
  - [x] 3.3 Buy/sell with virtual $10,000, portfolio, trade history.
  - [x] 3.4 Deadline settlement from live data with resolution log.
  - [x] 3.5 Leaderboard (seeded demo traders).
- [x] 4. Implement `apps/launch-radar` (watchlist):
  - [x] 4.1 Live launch list sorted by market cap.
  - [x] 4.2 Watchlist persisted in localStorage.
  - [x] 4.3 Threshold alerts ($100k / $500k / $1M) as row badges.
  - [x] 4.4 No trading UI — monitoring only.
- [x] 5. Verify: `npm install`, `npm run check`, `npm run verify`,
      `npm run build`, serve both apps and smoke-test over HTTP.
- [ ] 6. Record the demo video (under 3 minutes, public YouTube) —
      parent's step, needs a screen recording + upload.
- [ ] 7. Publish the repo to public GitHub and submit on Devpost —
      parent's step (registration + submission form).
