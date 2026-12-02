import { LMSR_B } from './types.js';

/**
 * Logarithmic Market Scoring Rule (LMSR) pricing.
 * A winning share pays $1. With outstanding shares qYes/qNo and
 * liquidity b, cost(q) = b * ln(exp(qYes/b) + exp(qNo/b)).
 * Prices always sum to 1.
 */

export function cost(qYes: number, qNo: number, b = LMSR_B): number {
  const a = qYes / b;
  const c = qNo / b;
  const m = Math.max(a, c);
  return b * (m + Math.log(Math.exp(a - m) + Math.exp(c - m)));
}

export function priceYes(qYes: number, qNo: number, b = LMSR_B): number {
  const a = Math.exp(qYes / b);
  const c = Math.exp(qNo / b);
  return a / (a + c);
}

export function priceNo(qYes: number, qNo: number, b = LMSR_B): number {
  return 1 - priceYes(qYes, qNo, b);
}

/** Cost of buying `shares` of one outcome. */
export function buyCost(
  qYes: number,
  qNo: number,
  outcome: 'YES' | 'NO',
  shares: number,
  b = LMSR_B,
): number {
  if (shares <= 0) return 0;
  const after = outcome === 'YES' ? cost(qYes + shares, qNo, b) : cost(qYes, qNo + shares, b);
  return after - cost(qYes, qNo, b);
}

/** Proceeds of selling `shares` of one outcome (must be <= outstanding). */
export function sellProceeds(
  qYes: number,
  qNo: number,
  outcome: 'YES' | 'NO',
  shares: number,
  b = LMSR_B,
): number {
  if (shares <= 0) return 0;
  const before = cost(qYes, qNo, b);
  const after = outcome === 'YES' ? cost(qYes - shares, qNo, b) : cost(qYes, qNo - shares, b);
  return before - after;
}

export function createMarket(
  launch: { mint: string; symbol: string; name: string },
  kind: 'mcap' | 'migrate',
  targetUsd: number,
  now = Date.now(),
): import('./types.js').Market {
  const question =
    kind === 'mcap'
      ? `Will ${launch.symbol} reach $${targetUsd >= 1000 ? `${targetUsd / 1000}k` : targetUsd} market cap within 24h of launch?`
      : `Will ${launch.symbol} migrate to PumpSwap within 24h of launch?`;
  return {
    id: `${launch.mint.slice(0, 8)}-${kind}`,
    mint: launch.mint,
    symbol: launch.symbol,
    tokenName: launch.name,
    kind,
    question,
    targetUsd,
    createdAt: now,
    deadlineAt: now + 24 * 3600 * 1000,
    qYes: 0,
    qNo: 0,
    volumeUsd: 0,
    resolved: false,
    outcome: null,
    resolutionReason: null,
    resolvedAt: null,
  };
}
