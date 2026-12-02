import type { Launch } from './types.js';

const PROFILES_URL = 'https://api.dexscreener.com/token-profiles/latest/v1';

/** DEXs that count as "migrated" for the migrate market. */
export const MIGRATED_DEX_IDS = new Set(['pumpswap', 'raydium', 'orca', 'meteora']);

export function isMigrated(dexId: string): boolean {
  return MIGRATED_DEX_IDS.has(dexId.toLowerCase());
}

interface DexProfile {
  chainId?: string;
  tokenAddress?: string;
  icon?: string;
  description?: string;
}

interface DexPair {
  chainId?: string;
  dexId?: string;
  pairAddress?: string;
  baseToken?: { symbol?: string; name?: string };
  priceUsd?: string;
  marketCap?: number;
}

interface DexTokensResponse {
  pairs?: DexPair[];
}

/**
 * Enrich one launch with real price / market cap / symbol from the
 * DexScreener token-pairs endpoint. The token-profiles endpoint used for
 * discovery carries none of these, so without this call every live launch
 * would show price 0 and market cap 0 with a guessed symbol (found by a
 * Kiro review session, KIRO-SESSION-1.md). Failures fall back to the
 * discovered values so one bad token never breaks the whole feed.
 */
async function enrichLaunch(
  p: DexProfile,
  fallbackSymbol: string,
  launchedAt: number,
): Promise<Launch> {
  const fallback: Launch = {
    mint: p.tokenAddress as string,
    symbol: fallbackSymbol,
    name: p.description ?? 'Unknown token',
    launchedAt,
    marketCapUsd: 0,
    priceUsd: 0,
    dexId: 'pumpfun',
    pairAddress: '',
    url: `https://dexscreener.com/solana/${p.tokenAddress}`,
    source: 'live' as const,
  };
  try {
    const res = await fetch(`https://api.dexscreener.com/latest/dex/tokens/${p.tokenAddress}`);
    if (!res.ok) return fallback;
    const data: DexTokensResponse = await res.json();
    const pair = (data.pairs ?? []).find((x) => x.chainId === 'solana') ?? data.pairs?.[0];
    if (!pair) return fallback;
    return {
      ...fallback,
      symbol: (pair.baseToken?.symbol ?? fallbackSymbol).toUpperCase().slice(0, 12),
      name: pair.baseToken?.name ?? fallback.name,
      marketCapUsd: pair.marketCap ?? 0,
      priceUsd: Number(pair.priceUsd ?? 0) || 0,
      dexId: pair.dexId ?? fallback.dexId,
      pairAddress: pair.pairAddress ?? '',
    };
  } catch {
    return fallback;
  }
}

/**
 * Fetch the latest token profiles and keep Solana ones, then enrich each
 * with live price / market cap / symbol from the token-pairs endpoint.
 * Returns { launches, live } — live=false when the fetch failed so the
 * caller can fall back to the demo feed.
 */
export async function fetchLiveLaunches(limit = 12): Promise<{ launches: Launch[]; live: boolean }> {
  try {
    const res = await fetch(PROFILES_URL);
    if (!res.ok) return { launches: [], live: false };
    const profiles: DexProfile[] = await res.json();
    const now = Date.now();
    const solana = profiles.filter((p) => p.chainId === 'solana' && p.tokenAddress).slice(0, limit);
    const launches: Launch[] = await Promise.all(
      solana.map((p, i) =>
        enrichLaunch(p, (p.description ?? 'TOKEN').split(' ')[0].toUpperCase().slice(0, 8) || 'TOKEN', now - i * 47 * 60 * 1000),
      ),
    );
    return { launches, live: launches.length > 0 };
  } catch {
    return { launches: [], live: false };
  }
}

const DEMO_SYMBOLS = ['MOON', 'PUMPK', 'GHOST', 'WITCH', 'BAT', 'COVEN', 'HEX', 'SPOOK'];

/** Seeded demo launches — clearly labelled, used only when live data fails. */
export function demoLaunches(now = Date.now()): Launch[] {
  return DEMO_SYMBOLS.map((symbol, i) => ({
    mint: `DemoMint${symbol}${'0'.repeat(32)}`.slice(0, 44),
    symbol,
    name: `${symbol} Token`,
    launchedAt: now - (i + 1) * 52 * 60 * 1000,
    marketCapUsd: [42000, 87000, 61000, 123000, 28000, 54000, 96000, 31000][i],
    priceUsd: [0.000042, 0.000087, 0.000061, 0.000123, 0.000028, 0.000054, 0.000096, 0.000031][i],
    dexId: i % 3 === 0 ? 'pumpswap' : 'pumpfun',
    pairAddress: '',
    url: 'https://dexscreener.com/solana',
    source: 'demo' as const,
  }));
}
