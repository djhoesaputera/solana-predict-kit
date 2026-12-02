import { useEffect, useMemo, useState } from 'react';
import {
  STARTING_BALANCE,
  buyCost,
  createMarket,
  demoLaunches,
  fetchLiveLaunches,
  fmtPct,
  fmtUsd,
  isMigrated,
  priceNo,
  priceYes,
  sellProceeds,
  timeAgo,
  timeLeft,
  truncateMint,
  type Launch,
  type Market,
  type Outcome,
  type Portfolio,
} from '@solana-predict-kit/foundation';
import './styles.css';

const PORTFOLIO_KEY = 'launch-odds-portfolio-v1';

function loadPortfolio(): Portfolio {
  try {
    const raw = localStorage.getItem(PORTFOLIO_KEY);
    if (raw) return JSON.parse(raw) as Portfolio;
  } catch {
    /* fall through */
  }
  return { balanceUsd: STARTING_BALANCE, positions: [], trades: [], settled: [] };
}

const DEMO_TRADERS = [
  { name: 'GhostTrader', pnl: 1240 },
  { name: 'PumpkinKing', pnl: 860 },
  { name: 'WitchWallet', pnl: 430 },
  { name: 'BatSignal', pnl: -120 },
  { name: 'CovenCalls', pnl: -310 },
];

export default function App() {
  const [launches, setLaunches] = useState<Launch[]>([]);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [portfolio, setPortfolio] = useState<Portfolio>(loadPortfolio);
  const [shares, setShares] = useState(10);
  const [notice, setNotice] = useState('');
  const [log, setLog] = useState<string[]>([]);

  useEffect(() => {
    localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(portfolio));
  }, [portfolio]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { launches: liveLaunches, live: ok } = await fetchLiveLaunches(8);
      const feed = ok ? liveLaunches : demoLaunches();
      if (cancelled) return;
      setLaunches(feed);
      setLive(ok);
      setLoading(false);
      // Enrich live launches with market cap / dex from pair search.
      if (ok) {
        const enriched = await Promise.all(
          feed.map(async (l) => {
            try {
              const res = await fetch(`https://api.dexscreener.com/latest/dex/search?q=${l.mint}`);
              const data = await res.json();
              const pair = (data.pairs ?? []).find((p: { chainId?: string }) => p.chainId === 'solana');
              if (!pair) return l;
              return { ...l, marketCapUsd: pair.marketCap ?? 0, priceUsd: Number(pair.priceUsd ?? 0), dexId: pair.dexId ?? l.dexId };
            } catch {
              return l;
            }
          }),
        );
        if (!cancelled) setLaunches(enriched);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    setMarkets((prev) => {
      const next = [...prev];
      for (const l of launches) {
        if (!next.some((m) => m.mint === l.mint && m.kind === 'mcap')) {
          next.push(createMarket(l, 'mcap', 100000, l.launchedAt));
        }
        if (!next.some((m) => m.mint === l.mint && m.kind === 'migrate')) {
          next.push(createMarket(l, 'migrate', 0, l.launchedAt));
        }
      }
      return next;
    });
  }, [launches]);

  const openValue = useMemo(
    () => portfolio.positions.reduce((sum, p) => sum + p.costUsd, 0),
    [portfolio.positions],
  );

  function trade(market: Market, outcome: Outcome, side: 'BUY' | 'SELL') {
    if (shares <= 0) return setNotice('Shares must be positive.');
    if (side === 'BUY') {
      const cost = buyCost(market.qYes, market.qNo, outcome, shares);
      if (cost > portfolio.balanceUsd) {
        return setNotice(`Not enough balance: ${shares} ${outcome} shares cost ${fmtUsd(cost)}, you have ${fmtUsd(portfolio.balanceUsd)}.`);
      }
      const updated: Market = {
        ...market,
        qYes: market.qYes + (outcome === 'YES' ? shares : 0),
        qNo: market.qNo + (outcome === 'NO' ? shares : 0),
        volumeUsd: market.volumeUsd + cost,
      };
      setMarkets((ms) => ms.map((m) => (m.id === market.id ? updated : m)));
      setPortfolio((p) => {
        const pos = p.positions.find((x) => x.marketId === market.id && x.outcome === outcome);
        const positions = pos
          ? p.positions.map((x) =>
              x.marketId === market.id && x.outcome === outcome
                ? { ...x, shares: x.shares + shares, costUsd: x.costUsd + cost }
                : x,
            )
          : [...p.positions, { marketId: market.id, outcome, shares, costUsd: cost }];
        return {
          ...p,
          balanceUsd: p.balanceUsd - cost,
          positions,
          trades: [
            { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now(), marketId: market.id, question: market.question, outcome, shares, pricePerShare: cost / shares, totalUsd: cost, side: 'BUY' as const },
            ...p.trades,
          ].slice(0, 50),
        };
      });
      setNotice(`Bought ${shares} ${outcome} @ ${fmtUsd(cost / shares)} — ${fmtUsd(cost)}.`);
    } else {
      const pos = portfolio.positions.find((x) => x.marketId === market.id && x.outcome === outcome);
      if (!pos || pos.shares < shares) return setNotice('You do not hold that many shares to sell.');
      const proceeds = sellProceeds(market.qYes, market.qNo, outcome, shares);
      const updated: Market = {
        ...market,
        qYes: market.qYes - (outcome === 'YES' ? shares : 0),
        qNo: market.qNo - (outcome === 'NO' ? shares : 0),
        volumeUsd: market.volumeUsd + proceeds,
      };
      setMarkets((ms) => ms.map((m) => (m.id === market.id ? updated : m)));
      setPortfolio((p) => ({
        ...p,
        balanceUsd: p.balanceUsd + proceeds,
        positions: p.positions
          .map((x) =>
            x.marketId === market.id && x.outcome === outcome
              ? { ...x, shares: x.shares - shares, costUsd: Math.max(0, x.costUsd - (x.costUsd / x.shares) * shares) }
              : x,
          )
          .filter((x) => x.shares > 0),
        trades: [
          { id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, at: Date.now(), marketId: market.id, question: market.question, outcome, shares, pricePerShare: proceeds / shares, totalUsd: proceeds, side: 'SELL' as const },
          ...p.trades,
        ].slice(0, 50),
      }));
      setNotice(`Sold ${shares} ${outcome} for ${fmtUsd(proceeds)}.`);
    }
  }

  function settlePastDue() {
    const now = Date.now();
    const lines: string[] = [];
    const launchByMint = new Map(launches.map((l) => [l.mint, l]));
    let settledCount = 0;
    setMarkets((ms) =>
      ms.map((m) => {
        if (m.resolved || m.deadlineAt > now) return m;
        const launch = launchByMint.get(m.mint);
        if (!launch || (launch.source === 'live' && launch.marketCapUsd === 0 && m.kind === 'mcap')) {
          lines.push(`${m.symbol} ${m.kind}: unresolved — data unavailable`);
          return m;
        }
        const outcome: Outcome =
          m.kind === 'mcap'
            ? launch.marketCapUsd >= m.targetUsd
              ? 'YES'
              : 'NO'
            : isMigrated(launch.dexId)
              ? 'YES'
              : 'NO';
        const reason =
          m.kind === 'mcap'
            ? `market cap ${fmtUsd(launch.marketCapUsd)} vs target ${fmtUsd(m.targetUsd)}`
            : `dex is ${launch.dexId}`;
        lines.push(`${m.symbol} ${m.kind}: ${outcome} (${reason})`);
        settledCount++;
        setPortfolio((p) => {
          const winners = p.positions.filter((x) => x.marketId === m.id && x.outcome === outcome);
          const payout = winners.reduce((s, x) => s + x.shares, 0);
          return {
            ...p,
            balanceUsd: p.balanceUsd + payout,
            positions: p.positions.filter((x) => x.marketId !== m.id),
            settled: payout > 0 ? [...p.settled, { marketId: m.id, question: m.question, outcome, payoutUsd: payout, at: now }] : p.settled,
          };
        });
        return { ...m, resolved: true, outcome, resolutionReason: reason, resolvedAt: now };
      }),
    );
    setLog((l) => [...lines, ...l].slice(0, 20));
    setNotice(settledCount === 0 ? 'No past-due markets to settle.' : `Settled ${settledCount} market(s).`);
  }

  const youPnl = portfolio.balanceUsd + openValue - STARTING_BALANCE;
  const board = [...DEMO_TRADERS.map((t) => ({ name: t.name, pnl: t.pnl })), { name: 'You', pnl: Math.round(youPnl) }].sort((a, b) => b.pnl - a.pnl);

  return (
    <div className="page">
      <header>
        <h1>🎃 LaunchOdds</h1>
        <p>Prediction markets for new Solana launches — paper trading, no real money.</p>
        <div className="badges">
          <span className={live ? 'badge live' : 'badge demo'}>{live ? '● live data' : '● demo data'}</span>
          <span className="badge">Balance {fmtUsd(portfolio.balanceUsd)}</span>
          <span className="badge">Open value {fmtUsd(openValue)}</span>
        </div>
      </header>

      {notice && <div className="notice">{notice}</div>}
      {loading && <p>Loading launches…</p>}

      <section>
        <h2>Markets</h2>
        {markets.map((m) => (
          <article key={m.id} className="market">
            <div className="q">{m.question}</div>
            <div className="meta">
              {m.symbol} · {truncateMint(m.mint)} · ends in {timeLeft(m.deadlineAt - Date.now())} · vol {fmtUsd(m.volumeUsd)}
            </div>
            {m.resolved ? (
              <div className="resolved">
                Resolved {m.outcome} — {m.resolutionReason}
              </div>
            ) : (
              <div className="prices">
                <button onClick={() => trade(m, 'YES', 'BUY')}>YES {fmtPct(priceYes(m.qYes, m.qNo))}</button>
                <button onClick={() => trade(m, 'NO', 'BUY')}>NO {fmtPct(priceNo(m.qYes, m.qNo))}</button>
                <button onClick={() => trade(m, 'YES', 'SELL')}>Sell YES</button>
                <button onClick={() => trade(m, 'NO', 'SELL')}>Sell NO</button>
                <label>
                  shares
                  <input type="number" min={1} value={shares} onChange={(e) => setShares(Number(e.target.value))} />
                </label>
              </div>
            )}
          </article>
        ))}
        <button className="settle" onClick={settlePastDue}>
          Resolve past-due markets
        </button>
      </section>

      <section>
        <h2>Launches</h2>
        <ul className="launches">
          {launches.map((l) => (
            <li key={l.mint}>
              <strong>{l.symbol}</strong> {l.name} · {fmtUsd(l.marketCapUsd)} mcap · {timeAgo(l.launchedAt)} · {l.dexId}
            </li>
          ))}
        </ul>
      </section>

      <section>
        <h2>Your portfolio</h2>
        {portfolio.positions.length === 0 ? (
          <p>No open positions yet.</p>
        ) : (
          <ul>
            {portfolio.positions.map((p) => (
              <li key={`${p.marketId}-${p.outcome}`}>
                {p.outcome} × {p.shares.toFixed(1)} on {p.marketId} — cost {fmtUsd(p.costUsd)}
              </li>
            ))}
          </ul>
        )}
        <h3>Recent trades</h3>
        <ul>
          {portfolio.trades.slice(0, 8).map((t) => (
            <li key={t.id}>
              {t.side} {t.shares.toFixed(1)} {t.outcome} @ {fmtUsd(t.pricePerShare)} — {fmtUsd(t.totalUsd)}
            </li>
          ))}
        </ul>
        {log.length > 0 && (
          <>
            <h3>Settlement log</h3>
            <ul>
              {log.map((line, i) => (
                <li key={i}>{line}</li>
              ))}
            </ul>
          </>
        )}
      </section>

      <section>
        <h2>Leaderboard (paper)</h2>
        <ol>
          {board.map((t) => (
            <li key={t.name}>
              {t.name}: {t.pnl >= 0 ? '+' : ''}
              {fmtUsd(t.pnl)}
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
