# Structure Steering

```
.
├── .kiro/                  # Kiro artifacts — NEVER gitignore this directory
│   ├── steering/           # product.md, tech.md, structure.md (this file)
│   ├── specs/solana-predict-kit/
│   │   ├── requirements.md # EARS requirements
│   │   ├── design.md       # architecture + data flow
│   │   └── tasks.md        # implementation task list
│   ├── hooks/              # agent hooks (on-save checks)
│   ├── agents/             # custom agent definitions
│   └── settings/mcp.json   # MCP servers
├── packages/
│   └── foundation/         # @solana-predict-kit/foundation (zero deps)
│       ├── src/            # types.ts, lmsr.ts, feed.ts, format.ts
│       └── test/           # verify.mjs — property checks, run with node
├── apps/
│   ├── launch-odds/        # app 1: prediction market (Vite + React)
│   └── launch-radar/       # app 2: launch watchlist (Vite + React)
├── README.md
├── KIRO-USAGE.md           # how Kiro was used (for the Devpost write-up)
└── LICENSE                 # MIT
```

## Rules

- The foundation never imports from `apps/`. Apps import only from
  `@solana-predict-kit/foundation` and their own `src/`.
- Each app is independently runnable: `npm run dev --workspace=apps/launch-odds`.
- Shared UI patterns (badges, money formatting) live in the foundation
  or are duplicated in the app — never create a third shared UI package;
  the template must stay lean.
- Every new feature starts as a requirement in
  `.kiro/specs/solana-predict-kit/requirements.md` before code is written.
