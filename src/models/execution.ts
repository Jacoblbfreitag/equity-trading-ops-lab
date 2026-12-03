/**
 * Executing a parent order through the day and measuring how well it went:
 * the intraday volume curve, VWAP/TWAP/POV schedules, a square-root impact model,
 * slippage vs arrival and vs VWAP, implementation shortfall, and live anomaly alerts.
 */
import { makeGaussian } from './math/rng';

/** Share of the day's volume in each of `n` buckets: the U-shape, with a spike at the close. */
export function volumeCurve(n = 17): number[] {
  const w = Array.from({ length: n }, (_, i) => {
    const x = i / (n - 1);
    return 1 + 3.2 * (x - 0.45) ** 2 + (i === 0 ? 0.8 : 0) + (i === n - 1 ? 2.2 : 0);
  });
  const total = w.reduce((s, v) => s + v, 0);
  return w.map((v) => v / total);
}

export type Algo = 'vwap' | 'twap' | 'pov';

export interface ExecInputs {
  side: 1 | -1;
  shares: number;
  adv: number;
  algo: Algo;
  /** Participation rate for POV, e.g. 0.1 = 10% of volume. */
  pov: number;
  /** Daily volatility as a fraction. */
  vol: number;
  /** Expected drift over the day in bp (alpha decay or momentum). */
  driftBp: number;
  halfSpreadBp: number;
  /** Impact coefficient: cost in bp = k × σ_daily(bp) × sqrt(participation). */
  impactK: number;
  seed: number;
  /** Start at bucket (lets you start the order late). */
  startBucket?: number;
}

export function simulateExecution(p: ExecInputs) {
  const curve = volumeCurve();
  const n = curve.length;
  const g = makeGaussian(p.seed);
  const start = p.startBucket ?? 0;
  const arrival = 100;
  const mid: number[] = [];
  let m = arrival;
  const bucketVol = p.vol / Math.sqrt(n);
  for (let i = 0; i < n; i++) {
    m *= Math.exp((p.driftBp * 1e-4) / n + bucketVol * g());
    mid.push(m);
  }
  const live = curve.map((c, i) => (i >= start ? c : 0));
  const liveTotal = live.reduce((s, v) => s + v, 0);
  const liveBuckets = n - start;
  let left = p.shares;
  const child: number[] = [];
  const fillPx: number[] = [];
  for (let i = 0; i < n; i++) {
    const mktVol = curve[i] * p.adv;
    let q = 0;
    if (i >= start) {
      if (p.algo === 'vwap') q = (p.shares * live[i]) / liveTotal;
      else if (p.algo === 'twap') q = p.shares / liveBuckets;
      else q = Math.min(left, p.pov * mktVol);
    }
    q = Math.min(q, left);
    left -= q;
    child.push(q);
    const participation = mktVol > 0 ? q / (mktVol + q) : 0;
    const costBp = p.halfSpreadBp + p.impactK * p.vol * 1e4 * Math.sqrt(participation);
    fillPx.push(mid[i] * (1 + p.side * costBp * 1e-4));
  }
  const filled = p.shares - left;
  const avgFill = filled > 0 ? child.reduce((s, q, i) => s + q * fillPx[i], 0) / filled : NaN;
  const marketVwap = curve.reduce((s, c, i) => s + (i >= start ? c * mid[i] : 0), 0) / liveTotal;
  const close = mid[n - 1];
  const vsArrivalBp = filled > 0 ? p.side * ((avgFill - arrival) / arrival) * 1e4 : 0;
  const vsVwapBp = filled > 0 ? p.side * ((avgFill - marketVwap) / marketVwap) * 1e4 : 0;
  const shortfall = implementationShortfall(p.side, arrival, avgFill, filled, p.shares, close);
  return { curve, mid, child, fillPx, filled, unfilled: left, avgFill, arrival, marketVwap, close, vsArrivalBp, vsVwapBp, shortfall, cumFilled: cumsum(child) };
}

const cumsum = (xs: number[]) => xs.reduce<number[]>((acc, v) => [...acc, (acc[acc.length - 1] ?? 0) + v], []);

/**
 * Implementation shortfall vs the arrival price, split into the cost of what was traded
 * and the opportunity cost of what was not (marked at the close). In money and bp of the intended notional.
 */
export function implementationShortfall(side: 1 | -1, arrival: number, avgFill: number, filled: number, intended: number, close: number) {
  const execution = filled > 0 ? side * (avgFill - arrival) * filled : 0;
  const opportunity = side * (close - arrival) * (intended - filled);
  const notional = arrival * intended;
  return { execution, opportunity, total: execution + opportunity, bp: ((execution + opportunity) / notional) * 1e4 };
}

export interface LiveStats {
  ordersSent: number;
  rejects: number;
  cancels: number;
  filledShares: number;
  targetShares: number;
  minutesSinceLastFill: number;
  slippageBp: number;
  expectedSlippageBp: number;
}

export interface Alert {
  level: 'ok' | 'warn' | 'escalate';
  text: string;
}

/** The checks an operations analyst runs on a live strategy, with rule-of-thumb thresholds. */
export function liveAlerts(s: LiveStats): Alert[] {
  const out: Alert[] = [];
  const rejectRate = s.ordersSent ? s.rejects / s.ordersSent : 0;
  const cancelRate = s.ordersSent ? s.cancels / s.ordersSent : 0;
  const fillRatio = s.targetShares ? s.filledShares / s.targetShares : 1;
  if (rejectRate > 0.05) out.push({ level: 'escalate', text: `Reject rate ${(rejectRate * 100).toFixed(1)}%: check broker connection, limits, symbol mapping and halts` });
  else if (rejectRate > 0.01) out.push({ level: 'warn', text: `Reject rate ${(rejectRate * 100).toFixed(1)}%: read the reject reasons` });
  if (cancelRate > 0.9) out.push({ level: 'warn', text: `Cancel rate ${(cancelRate * 100).toFixed(0)}%: is the algo chasing the price, or near an order-to-trade limit?` });
  if (s.minutesSinceLastFill > 20 && fillRatio < 0.95) out.push({ level: 'escalate', text: `No fills for ${s.minutesSinceLastFill} min while ${((1 - fillRatio) * 100).toFixed(0)}% is unfilled: halt, stuck order or dead session?` });
  if (fillRatio > 1.001) out.push({ level: 'escalate', text: `Overfilled: ${(fillRatio * 100).toFixed(1)}% of target. Unintended position: stop the strategy on this name and reconcile` });
  if (s.slippageBp - s.expectedSlippageBp > 15) out.push({ level: 'warn', text: `Slippage ${s.slippageBp.toFixed(0)}bp vs ${s.expectedSlippageBp.toFixed(0)}bp expected: news, a wide spread or a bad limit price?` });
  if (out.length === 0) out.push({ level: 'ok', text: 'All checks within tolerance' });
  return out;
}
