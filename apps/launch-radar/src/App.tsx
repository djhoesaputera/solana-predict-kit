import { useEffect, useMemo, useState } from 'react';
import {
  demoLaunches,
  fetchLiveLaunches,
  fmtUsd,
  timeAgo,
  truncateMint,
  type Launch,
} from '@solana-predict-kit/foundation';
import './styles.css';

const WATCH_KEY = 'launch-radar-watchlist-v1';
const THRESHOLD_KEY = 'launch-radar-thresholds-v1';
const THRESHOLDS = [100_000, 500_000, 1_000_000];

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [launches, setLaunches] = useState<Launch[]>([]);
  const [live, setLive] = useState(false);
  const [loading, setLoading] = useState(true);
  const [watch, setWatch] = useState<string[]>(() => loadJson(WATCH_KEY, []));
  const [thresholds, setThresholds] = useState<Record<string, number>>(() => loadJson(THRESHOLD_KEY, {}));
  const [query, setQuery] = useState('');
  const [onlyWatched, setOnlyWatched] = useState(false);

  useEffect(() => {
    localStorage.setItem(WATCH_KEY, JSON.stringify(watch));
  }, [watch]);
  useEffect(() => {
    localStorage.setItem(THRESHOLD_KEY, JSON.stringify(thresholds));
  }, [thresholds]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const { launches: liveLaunches, live: ok } = await fetchLiveLaunches(12);
      if (cancelled) return;
      setLaunches(ok ? liveLaunches : demoLaunches());
      setLive(ok);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return launches
      .filter((l) => (!q || l.symbol.toLowerCase().includes(q) || l.name.toLowerCase().includes(q)))
      .filter((l) => !onlyWatched || watch.includes(l.mint))
      .sort((a, b) => b.marketCapUsd - a.marketCapUsd || b.launchedAt - a.launchedAt);
  }, [launches, query, onlyWatched, watch]);

  function toggleWatch(mint: string) {
    setWatch((w) => (w.includes(mint) ? w.filter((x) => x !== mint) : [...w, mint]));
  }

  function crossed(l: Launch): number | null {
    const t = thresholds[l.mint];
    if (!t) return null;
    return l.marketCapUsd >= t ? t : null;
  }

  return (
    <div className="page">
      <header>
        <h1>👻 LaunchRadar</h1>
        <p>Watch new Solana launches. Monitoring only — no trading here.</p>
        <span className={live ? 'badge live' : 'badge demo'}>{live ? '● live data' : '● demo data'}</span>
        <span className="badge">{watch.length} watched</span>
      </header>

      <div className="controls">
        <input placeholder="Search symbol or name…" value={query} onChange={(e) => setQuery(e.target.value)} />
        <label>
          <input type="checkbox" checked={onlyWatched} onChange={(e) => setOnlyWatched(e.target.checked)} /> watched only
        </label>
      </div>

      {loading && <p>Loading launches…</p>}

      <table>
        <thead>
          <tr>
            <th>Token</th>
            <th>Market cap</th>
            <th>Launched</th>
            <th>DEX</th>
            <th>Alert at</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((l) => {
            const hit = crossed(l);
            const watched = watch.includes(l.mint);
            return (
              <tr key={l.mint} className={hit ? 'alert' : ''}>
                <td>
                  <strong>{l.symbol}</strong> {l.name}
                  <div className="mint">{truncateMint(l.mint)}</div>
                  {hit && <span className="alert-badge">⚠ crossed {fmtUsd(hit)}</span>}
                  {Date.now() - l.launchedAt < 3600 * 1000 && <span className="new-badge">NEW</span>}
                </td>
                <td>{fmtUsd(l.marketCapUsd)}</td>
                <td>{timeAgo(l.launchedAt)}</td>
                <td>{l.dexId}</td>
                <td>
                  {watched ? (
                    <select
                      value={thresholds[l.mint] ?? 100_000}
                      onChange={(e) => setThresholds((t) => ({ ...t, [l.mint]: Number(e.target.value) }))}
                    >
                      {THRESHOLDS.map((t) => (
                        <option key={t} value={t}>
                          {fmtUsd(t)}
                        </option>
                      ))}
                    </select>
                  ) : (
                    '—'
                  )}
                </td>
                <td>
                  <button onClick={() => toggleWatch(l.mint)}>{watched ? '★ Watching' : '☆ Watch'}</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      {rows.length === 0 && !loading && <p>No launches match.</p>}
    </div>
  );
}
