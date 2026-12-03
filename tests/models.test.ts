import { describe, expect, it } from 'vitest';
import { extraTopics, interviewQuestions } from '../src/data/interview';
import { universe } from '../src/data/universe';
import { lessons } from '../src/lessons';
import { addLimit, auctionCurves, bestBidAsk, spreadBp, uncross, walkBook, type BookOrder } from '../src/models/market';
import { incomeStatement, peRatio, reactionPath, sue } from '../src/models/statements';
import { backtestZ, halfLife, rollingZ, simulatePair } from '../src/models/statarb';
import { lookAhead, robustSigma, validateSeries } from '../src/models/validation';
import { implementationShortfall, liveAlerts, simulateExecution, volumeCurve } from '../src/models/execution';
import { checkLimits, daysToLiquidate, exposures, unintended, type Position } from '../src/models/risk';
import { applySplit, backAdjust, dividendCash, dividendFactor, mergerSpread, simpleReturns } from '../src/models/corpactions';
import { addBusinessDays, positionsFrom, reconcile, settlementDate, type Exec } from '../src/models/posttrade';
import { drillKinds, isCorrect, makeQuestion, parseAnswer } from '../src/models/drill';

describe('data', () => {
  it('every lesson has at least two interview questions, every question a valid topic', () => {
    for (const l of lessons) expect(interviewQuestions.filter((q) => q.topic === l.id).length).toBeGreaterThanOrEqual(2);
    const topics = new Set([...lessons.map((l) => l.id), ...Object.keys(extraTopics)]);
    expect(interviewQuestions.filter((q) => !topics.has(q.topic))).toEqual([]);
  });
  it('tickers are unique', () => {
    expect(new Set(universe.map((s) => s.ticker)).size).toBe(universe.length);
  });
});

describe('market', () => {
  const o = (id: number, trader: string, side: 'buy' | 'sell', price: number, qty: number): BookOrder => ({ id, trader, side, price, qty, time: id });
  it('price–time priority and trading at the resting price', () => {
    const book = [o(1, 'A', 'sell', 10.01, 600), o(2, 'B', 'sell', 10.01, 400), o(3, 'C', 'sell', 10.02, 1000)];
    const r = addLimit(book, o(4, 'X', 'buy', 10.02, 800));
    expect(r.fills).toEqual([
      { buyer: 'X', seller: 'A', price: 10.01, qty: 600, aggressor: 'X' },
      { buyer: 'X', seller: 'B', price: 10.01, qty: 200, aggressor: 'X' },
    ]);
    expect(bestBidAsk(r.book).ask?.qty).toBe(200);
  });
  it('a non-crossing order rests', () => {
    const r = addLimit([o(1, 'A', 'sell', 10.02, 100)], o(2, 'X', 'buy', 10.01, 50));
    expect(r.fills).toEqual([]);
    expect(bestBidAsk(r.book).bid?.price).toBe(10.01);
  });
  it('spread and walking the book', () => {
    expect(spreadBp(50, 50.02)).toBeCloseTo(3.9992, 3);
    const w = walkBook([{ price: 50.02, qty: 1600 }, { price: 50.03, qty: 1500 }], 3000);
    expect(w.avg).toBeCloseTo((1600 * 50.02 + 1400 * 50.03) / 3000, 10);
    expect(walkBook([{ price: 10, qty: 100 }], 300).unfilled).toBe(200);
  });
  it('auction maximises volume', () => {
    const orders = [
      { side: 'buy' as const, price: 10.2, qty: 100 },
      { side: 'buy' as const, price: 10.0, qty: 200 },
      { side: 'sell' as const, price: 9.9, qty: 150 },
      { side: 'sell' as const, price: 10.1, qty: 200 },
    ];
    const r = uncross(orders, 10);
    expect(r.volume).toBe(150);
    const c = auctionCurves(orders, [9.9, 10.2]);
    expect(c.demand).toEqual([300, 100]);
    expect(c.supply).toEqual([150, 350]);
  });
});

describe('statements', () => {
  it('income statement adds up', () => {
    const is = incomeStatement({ revenue: 1000, grossMargin: 0.5, opexPctRevenue: 0.2, interest: 50, taxRate: 0.2, shares: 100 });
    expect(is.ebit).toBeCloseTo(300, 10);
    expect(is.netIncome).toBeCloseTo(200, 10);
    expect(is.eps).toBeCloseTo(2, 10);
    expect(peRatio(30, 2)).toBe(15);
    expect(Number.isNaN(peRatio(30, -1))).toBe(true);
  });
  it('SUE and the reaction direction', () => {
    expect(sue(2.1, 2, 0.02)).toBeCloseTo(5, 10);
    const p = reactionPath({ sue: 2, jumpPerSue: 1.5, driftPerSue: 0.1, noise: 0, days: 20, seed: 1 });
    expect(p.car[5]).toBeCloseTo(3, 10);
    expect(p.car[p.car.length - 1]).toBeGreaterThan(3);
  });
});

describe('stat arb', () => {
  it('half-life recovers the simulated speed of reversion', () => {
    const { spread } = simulatePair({ days: 5000, seed: 3, kappa: 0.1, sigma: 0.01, breakDay: -1, breakJump: 0 });
    expect(halfLife(spread)).toBeGreaterThan(5);
    expect(halfLife(spread)).toBeLessThan(8.5);
  });
  it('rolling z is null before the window and standardised after', () => {
    const z = rollingZ([1, 2, 3, 4, 5], 3);
    expect(z.slice(0, 2)).toEqual([null, null]);
    expect(z[2]).toBeCloseTo(1, 10);
  });
  it('a mean-reverting spread makes money before costs; costs reduce it', () => {
    const { spread } = simulatePair({ days: 2000, seed: 9, kappa: 0.15, sigma: 0.01, breakDay: -1, breakJump: 0 });
    const z = rollingZ(spread, 60);
    const free = backtestZ(spread, z, 2, 0.5, 6, 0);
    const costly = backtestZ(spread, z, 2, 0.5, 6, 20);
    expect(free.pnl[free.pnl.length - 1]).toBeGreaterThan(0);
    expect(costly.pnl[costly.pnl.length - 1]).toBeLessThan(free.pnl[free.pnl.length - 1]);
    expect(free.position.every((p) => p === -1 || p === 0 || p === 1)).toBe(true);
  });
});

describe('validation', () => {
  it('robust sigma ignores one outlier', () => {
    const xs = [0.01, -0.01, 0.012, -0.008, 0.009, -0.011, 2];
    expect(robustSigma(xs)).toBeLessThan(0.03);
  });
  it('flags missing, stale, split-like and zero volume', () => {
    const closes = [100, 101, null, 102, 102, 102, 51, 52, 51.5, 52];
    const volumes = [1, 1, 1, 1, 1, 1, 1, 0, 1, 1];
    const kinds = validateSeries(closes, volumes, { jumpSigma: 5, staleDays: 3 }).map((i) => i.kind);
    expect(kinds).toContain('missing');
    expect(kinds).toContain('stale');
    expect(kinds).toContain('split-like');
    expect(kinds).toContain('zero-volume');
    const known = validateSeries(closes, volumes, { jumpSigma: 5, staleDays: 3, knownActions: [6] }).map((i) => i.kind);
    expect(known).not.toContain('split-like');
  });
  it('look-ahead', () => {
    expect(lookAhead([{ id: 'a', published: 10 }, { id: 'b', published: 20 }], 15).map((i) => i.detail)).toEqual(['b published after the cut-off']);
  });
});

describe('execution', () => {
  it('volume curve sums to one and is U-shaped', () => {
    const c = volumeCurve();
    expect(c.reduce((s, v) => s + v, 0)).toBeCloseTo(1, 12);
    expect(c[0]).toBeGreaterThan(c[8]);
    expect(c[c.length - 1]).toBeGreaterThan(c[8]);
  });
  it('VWAP and TWAP complete; costs rise with size', () => {
    const base = { side: 1 as const, adv: 1e6, algo: 'vwap' as const, pov: 0.1, vol: 0.02, driftBp: 0, halfSpreadBp: 2, impactK: 0.5, seed: 1 };
    const small = simulateExecution({ ...base, shares: 10_000 });
    const big = simulateExecution({ ...base, shares: 200_000 });
    expect(small.unfilled).toBeCloseTo(0, 6);
    expect(big.vsVwapBp).toBeGreaterThan(small.vsVwapBp);
    const twap = simulateExecution({ ...base, algo: 'twap', shares: 50_000, startBucket: 10 });
    expect(twap.unfilled).toBeCloseTo(0, 6);
  });
  it('implementation shortfall splits execution and opportunity cost', () => {
    const s = implementationShortfall(1, 100, 100.2, 800, 1000, 101);
    expect(s.execution).toBeCloseTo(160, 8);
    expect(s.opportunity).toBeCloseTo(200, 8);
    expect(s.bp).toBeCloseTo((360 / 100000) * 1e4, 8);
  });
  it('alerts fire on overfills and reject spikes', () => {
    const calm = { ordersSent: 1000, rejects: 1, cancels: 500, filledShares: 90, targetShares: 100, minutesSinceLastFill: 2, slippageBp: 5, expectedSlippageBp: 6 };
    expect(liveAlerts(calm)[0].level).toBe('ok');
    expect(liveAlerts({ ...calm, filledShares: 105 }).some((a) => a.level === 'escalate')).toBe(true);
    expect(liveAlerts({ ...calm, rejects: 80 }).some((a) => a.level === 'escalate')).toBe(true);
  });
});

describe('risk', () => {
  const p = (ticker: string, sector: string, qty: number, price: number, beta: number, target = qty): Position => ({ ticker, sector, qty, target, price, prevClose: price, beta, idioVol: 0.02, adv: 1e6 });
  it('gross, net and beta-net', () => {
    const e = exposures([p('A', 'X', 500, 100, 0.8), p('B', 'Y', -400, 100, 1.2)]);
    expect(e.gross).toBe(90_000);
    expect(e.net).toBe(10_000);
    expect(e.betaNet).toBeCloseTo(-8_000, 8);
  });
  it('limits and unintended positions', () => {
    const ps = [p('A', 'X', 500, 100, 1, 400), p('B', 'X', -100, 100, 1, 0)];
    const b = checkLimits(ps, { gross: 50_000, net: 1e9, betaNet: 1e9, sectorNet: 1e9, singleName: 1e9, liquidityDays: 10 });
    expect(b.map((x) => x.what)).toContain('Gross exposure');
    expect(unintended(ps).map((x) => x.ticker)).toEqual(['A', 'B']);
    expect(daysToLiquidate(-180_000, 2_400_000, 0.1)).toBeCloseTo(0.75, 12);
  });
});

describe('corporate actions', () => {
  it('splits preserve value', () => {
    const s = applySplit(3000, 90, 3, 2);
    expect(s.qty).toBe(4500);
    expect(s.price).toBeCloseTo(60, 12);
    expect(s.qty * s.price).toBeCloseTo(270000, 6);
  });
  it('a short pays the dividend, offsetting the price drop', () => {
    expect(dividendCash(-10_000, 1.5)).toBe(-15_000);
    expect(dividendCash(10_000, 1.5, 0.15)).toBeCloseTo(12_750, 8);
  });
  it('back-adjusting removes the artificial drops', () => {
    const raw = [100, 100, 98, 98, 49, 49];
    const adj = backAdjust(raw, [{ index: 2, factor: dividendFactor(100, 2) }, { index: 4, factor: 0.5 }]);
    expect(simpleReturns(adj).every((r) => Math.abs(r) < 1e-12)).toBe(true);
    expect(adj[5]).toBe(49);
  });
  it('merger spread and implied probability', () => {
    const m = mergerSpread({ cash: 50, ratio: 0, acquirerPrice: 0, targetPrice: 47.5, daysToClose: 365, fallbackPrice: 40 });
    expect(m.impliedProb).toBeCloseTo(0.75, 12);
    expect(m.annualised).toBeCloseTo(2.5 / 47.5, 10);
  });
});

describe('post-trade', () => {
  const e = (id: string, side: 'B' | 'S', qty: number, price = 10, ticker = 'X'): Exec => ({ id, ticker, side, qty, price });
  it('classifies breaks', () => {
    const rows = reconcile([e('1', 'B', 100), e('2', 'S', 50), e('3', 'B', 10), e('4', 'B', 10)], [e('1', 'B', 100), e('2', 'B', 50), e('3', 'B', 10, 10.5), e('5', 'S', 5)]);
    const st = Object.fromEntries(rows.map((r) => [r.id, r.status]));
    expect(st).toEqual({ '1': 'matched', '2': 'side', '3': 'price', '4': 'missing at broker', '5': 'missing internally' });
    expect(rows.find((r) => r.id === '2')!.impact).toBe(1000);
  });
  it('positions roll forward', () => {
    expect(positionsFrom({ X: 100 }, [e('1', 'S', 30), e('2', 'B', 10, 1, 'Y')])).toEqual({ X: 70, Y: 10 });
  });
  it('settlement cycles skip weekends', () => {
    expect(addBusinessDays('2026-12-04', 1)).toBe('2026-12-07');
    expect(settlementDate('US', '2026-12-04')).toBe('2026-12-07');
    expect(settlementDate('EU', '2026-12-03')).toBe('2026-12-07');
    expect(settlementDate('EU', '2027-10-12')).toBe('2027-10-13');
  });
});

describe('drill', () => {
  it('every kind produces a self-consistent question', () => {
    for (const k of drillKinds) {
      for (let s = 1; s < 40; s++) {
        const q = makeQuestion(k.id, s);
        expect(Number.isFinite(q.answer)).toBe(true);
        expect(isCorrect(q, q.answer)).toBe(true);
      }
    }
  });
  it('parses typed answers', () => {
    expect(parseAnswer('25k')).toBe(25000);
    expect(parseAnswer('−1,500')).toBe(-1500);
    expect(parseAnswer('$1.5m')).toBe(1.5e6);
    expect(parseAnswer('6.38%')).toBeCloseTo(6.38, 12);
  });
});
