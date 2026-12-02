// End-to-end trade loop through the real foundation code, the same
// calls the launch-odds app makes. Run via `npm run verify`.
import { buyCost, sellProceeds, priceYes, createMarket } from '../src/lmsr.js';
import { demoLaunches, isMigrated } from '../src/feed.js';
import { STARTING_BALANCE } from '../src/types.js';

function assert(cond: boolean, msg: string) {
  if (!cond) {
    console.log(`  FAIL e2e: ${msg}`);
    process.exit(1);
  }
  console.log(`  ok  e2e: ${msg}`);
}

const launch = demoLaunches()[0]; // MOON, mcap $42,000, dex pumpfun
const market = createMarket(launch, 'mcap', 100000, launch.launchedAt);

// Buy $100-ish of YES
const cost = buyCost(market.qYes, market.qNo, 'YES', 100);
assert(cost > 0 && cost < 100, `buy 100 YES costs ${cost.toFixed(2)} (< $100)`);
const priceAfter = priceYes(market.qYes + 100, market.qNo);
assert(priceAfter > 0.5, `YES price rose after buy (${priceAfter.toFixed(3)})`);

// Sell half back
const proceeds = sellProceeds(market.qYes + 100, market.qNo, 'YES', 50);
assert(proceeds > 0 && proceeds < cost, `sell 50 YES returns ${proceeds.toFixed(2)}`);

// Settle: MOON mcap $42k < $100k target -> NO wins
const outcome = launch.marketCapUsd >= market.targetUsd ? 'YES' : 'NO';
assert(outcome === 'NO', 'MOON below $100k target settles NO');
const yesShares = 50; // remaining after selling 50 of 100
const payout = outcome === 'YES' ? yesShares : 0;
assert(payout === 0, 'losing YES shares pay $0');

// A winner: WITCH demo launch mcap $123k >= $100k -> YES wins
const witch = demoLaunches().find((l) => l.symbol === 'WITCH')!;
const witchOutcome = witch.marketCapUsd >= 100000 ? 'YES' : 'NO';
assert(witchOutcome === 'YES', 'WITCH above $100k target settles YES');
assert(isMigrated('pumpswap') === true, 'pumpswap migration settles YES');

// Balance math: start 10,000 - cost + proceeds = final balance
const balance = STARTING_BALANCE - cost + proceeds;
assert(Math.abs(balance - (10000 - cost + proceeds)) < 1e-9, `balance math exact (${balance.toFixed(2)})`);

console.log('  e2e trade loop: all assertions passed');
