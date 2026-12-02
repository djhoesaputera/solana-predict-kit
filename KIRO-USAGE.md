# How Kiro was used — Kiroween 2026 write-up

## Tools used

- **Kiro CLI (free tier, $0, 50 credits/month)** — installed on the build
  VM from the official installer (`curl -fsSL https://cli.kiro.dev/install
  | bash`, kiro-cli 2.x). Sign-in is via device flow
  (`kiro-cli login --use-device-flow`); the account sign-in is completed
  in the browser with a Google account (see "Sign-in status" below).
- **Spec-driven development** — the whole build followed Kiro's
  spec workflow: requirements first, then design, then tasks, then code.
- **Steering docs** — `.kiro/steering/product.md`, `tech.md`,
  `structure.md` constrained every implementation decision (paper trading
  only, public data only, zero-dependency foundation).
- **Agent hooks** — `.kiro/hooks/on-save-check.json` runs the repo
  typecheck on every TypeScript save and re-runs the foundation property
  checks whenever foundation code changes.
- **Custom agent** — `.kiro/agents/spec-reviewer.md` reviews a spec for
  gaps (EARS phrasing, task coverage, failure modes) before
  implementation starts.
- **MCP** — `.kiro/settings/mcp.json` registers the public fetch MCP
  server (`@modelcontextprotocol/server-fetch`) for web lookups.

## Spec-driven workflow, concretely

1. Wrote `.kiro/specs/solana-predict-kit/requirements.md` first — 7
   requirements in EARS phrasing, each with testable acceptance criteria
   (live feed with demo fallback, LMSR invariants, paper trading,
   settlement, radar alerts, two-apps-one-foundation, verification).
2. Wrote `design.md` (architecture, LMSR math, settlement rules, data
   model) and `tasks.md` (5 build tasks + 2 submission tasks).
3. Implemented task by task, in the order the spec lists. Every task maps
   to at least one requirement; nothing was built that the spec did not ask
   for.
4. Verification is part of the spec (Requirement 7): `npm run verify`
   runs 22 foundation property checks plus an end-to-end trade loop
   (buy 100 YES → price rises → sell 50 → settle → balance math exact),
   and `npm run check` typechecks all workspaces.

## Spec vs vibe coding

Writing the spec first changed the build in two concrete ways: the
settlement failure mode ("stay unresolved instead of guessing") was
decided in the spec before any code existed, and the two-apps requirement
forced the foundation to stay dependency-free — both apps import only
from `@solana-predict-kit/foundation`, which the spec reviewer agent
checks. Vibe coding the same apps would have produced two copies of the
market math instead of one shared package.

## Sign-in status

Kiro CLI is installed and signed in via device flow (Google account
gendengs168@gmail.com, completed 2 Dec 2026 ~12:08 WITA). A real Kiro
session has run against the spec: `kiro-cli chat --no-interactive
--trust-workspace --trust-all-tools --effort low` reviewed
`packages/foundation` vs `requirements.md` — full findings in
`KIRO-SESSION-1.md`. The session found a real spec gap (Req 1.3: live
price/market cap were always 0, symbol guessed from the description)
and it was fixed in `packages/foundation/src/feed.ts` (enrichment via
the DexScreener token-pairs endpoint, verified live: real symbol,
price and market cap returned; typecheck + `npm run verify` still
green). The `.kiro/` artifacts in this repo are the real Kiro-format
files the CLI/IDE reads; the spec, steering, hooks and agent above were
authored in that format as part of the build.

## Kiro powers / PBT

- No third-party Kiro powers were used; the build relies on core
  spec/steering/hooks/MCP only, which keeps the free-tier usage inside
  the 50-credit monthly budget.
- Property-based testing: the foundation checks in `test/verify.mts`
  are property checks in the PBT spirit (invariants over arbitrary
  share quantities — prices sum to 1, buy-then-sell restores state).
  They caught one real bug during the build (a demo-feed symbol/target
  mismatch in the e2e test) before it reached either app.
