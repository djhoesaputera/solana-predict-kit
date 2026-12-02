// Foundation property checks — run with: npm run verify
// Plain Node + TypeScript type-stripping (Node 24); no test framework.
import { buyCost, sellProceeds, priceYes, priceNo, cost, createMarket } from '../src/lmsr.js';
import { demoLaunches, isMigrated } from '../src/feed.js';
import { fmtUsd, truncateMint, timeLeft } from '../src/format.js';

let passed = 0;
let failed = 0;

function check(name: string, cond: boolean, detail = '') {
  if (cond) {
    passed++;
    console.log(`  ok  ${name}`);
  } else {
    failed++;
    console.log(`  FAIL ${name} ${detail}`);
  }
}

function approx(a: number, b: number, eps = 1e-9): boolean {
  return Math.abs(a - b) < eps;
}

console.log('LMSR invariants');
check('fresh market prices 50/50', approx(priceYes(0, 0), 0.5));
check('prices sum to 1', approx(priceYes(37, 82) + priceNo(37, 82), 1));
check('YES price rises with YES shares', priceYes(100, 0) > priceYes(0, 100));
check('cost grows with size', buyCost(0, 0, 'YES', 200) > buyCost(0, 0, 'YES', 100));
check('buying 100 YES costs less than $100', buyCost(0, 0, 'YES', 100) < 100);

console.log('buy-then-sell restores state');
{
  const c0 = cost(20, 30);
  const buy = buyCost(20, 30, 'YES', 50);
  const sell = sellProceeds(70, 30, 'YES', 50);
  check('buy then sell returns the same cost', approx(buy, sell, 1e-6), `buy=${buy} sell=${sell}`);
  check('cost after round-trip equals start', approx(c0, cost(20, 30)));
}

console.log('market creation');
{
  const m = createMarket({ mint: 'Abc123456789', symbol: 'MOON', name: 'Moon Token' }, 'mcap', 100000, 1000);
  check('mcap question mentions target', m.question.includes('100k'));
  check('market starts unresolved', m.resolved === false && m.outcome === null);
  check('deadline is 24h after creation', m.deadlineAt === 1000 + 24 * 3600 * 1000);
  const m2 = createMarket({ mint: 'Abc123456789', symbol: 'MOON', name: 'Moon Token' }, 'migrate', 0, 1000);
  check('migrate question mentions migration', m2.question.includes('migrate'));
}

console.log('settlement rules');
check('pumpswap counts as migrated', isMigrated('pumpswap'));
check('raydium counts as migrated', isMigrated('raydium'));
check('pumpfun does not count as migrated', !isMigrated('pumpfun'));

console.log('demo feed');
{
  const feed = demoLaunches(1_000_000_000);
  check('demo feed has 8 launches', feed.length === 8);
  check('all demo launches labelled demo', feed.every((l) => l.source === 'demo'));
  check('demo symbols unique', new Set(feed.map((l) => l.symbol)).size === 8);
}

console.log('formatting');
check('fmtUsd 1.5M', fmtUsd(1_500_000) === '$1.50M');
check('fmtUsd 2500', fmtUsd(2500) === '$2.5k');
check('truncateMint shortens', truncateMint('Abcdefghijklmnop') === 'Abcd…mnop');
check('timeLeft 90m', timeLeft(90 * 60 * 1000) === '1h 30m');
check('timeLeft past is ended', timeLeft(-1) === 'ended');

console.log(`\n${passed} passed, ${failed} failed`);
if (failed > 0) process.exit(1);
// NOTE: no process.exit(0) here — run-verify.mjs imports e2e.mjs after this file.
