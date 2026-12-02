export type Outcome = 'YES' | 'NO';
export type MarketKind = 'mcap' | 'migrate';

export interface Launch {
  mint: string;
  symbol: string;
  name: string;
  launchedAt: number; // ms epoch
  marketCapUsd: number;
  priceUsd: number;
  dexId: string;
  pairAddress: string;
  url: string;
  source: 'live' | 'demo';
}

export interface Market {
  id: string;
  mint: string;
  symbol: string;
  tokenName: string;
  kind: MarketKind;
  question: string;
  targetUsd: number;
  createdAt: number;
  deadlineAt: number;
  qYes: number; // outstanding YES shares
  qNo: number; // outstanding NO shares
  volumeUsd: number;
  resolved: boolean;
  outcome: Outcome | null;
  resolutionReason: string | null;
  resolvedAt: number | null;
}

export interface Position {
  marketId: string;
  outcome: Outcome;
  shares: number;
  costUsd: number;
}

export interface Trade {
  id: string;
  at: number;
  marketId: string;
  question: string;
  outcome: Outcome;
  shares: number;
  pricePerShare: number;
  totalUsd: number;
  side: 'BUY' | 'SELL';
}

export interface Portfolio {
  balanceUsd: number;
  positions: Position[];
  trades: Trade[];
  settled: { marketId: string; question: string; outcome: Outcome; payoutUsd: number; at: number }[];
}

export const STARTING_BALANCE = 10000;
export const LMSR_B = 100;
