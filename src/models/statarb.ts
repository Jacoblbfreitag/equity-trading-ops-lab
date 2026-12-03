/**
 * Statistical arbitrage on a pair: simulate two related stocks, build the spread,
 * turn it into a rolling z-score, trade it with entry/exit/stop rules, estimate the half-life.
 */
import { makeGaussian } from './math/rng';

export interface PairInputs {
  days: number;
  seed: number;
  /** Mean-reversion speed of the spread per day (0 = random walk). */
  kappa: number;
  /** Daily volatility of the spread shocks, in log points. */
  sigma: number;
  /** Day on which the relationship breaks (e.g. one stock receives a takeover bid); -1 for never. */
  breakDay: number;
  /** Size of the one-off jump at the break, in log points. */
  breakJump: number;
  /** Extra daily drift for 40 days after the break (e.g. the bid is raised, rival bidders appear). */
  breakDrift?: number;
}

/** Two log-price paths sharing a common market factor plus a mean-reverting spread. */
export function simulatePair(p: PairInputs) {
  const g = makeGaussian(p.seed);
  let m = Math.log(100);
  let s = 0;
  const a: number[] = [];
  const b: number[] = [];
  const spread: number[] = [];
  for (let t = 0; t < p.days; t++) {
    m += 0.012 * g();
    const kappa = p.breakDay >= 0 && t >= p.breakDay ? 0 : p.kappa;
    s += -kappa * s + p.sigma * g();
    if (t === p.breakDay) s += p.breakJump;
    if (p.breakDay >= 0 && t > p.breakDay && t <= p.breakDay + 40) s += p.breakDrift ?? 0;
    a.push(Math.exp(m + s / 2));
    b.push(Math.exp(m - s / 2));
    spread.push(s);
  }
  return { a, b, spread };
}

/** Rolling z-score (x − mean) / std over the trailing `window` points; null until enough history. */
export function rollingZ(xs: number[], window: number): (number | null)[] {
  return xs.map((_, i) => {
    if (i < window - 1) return null;
    const w = xs.slice(i - window + 1, i + 1);
    const m = w.reduce((s, v) => s + v, 0) / window;
    const sd = Math.sqrt(w.reduce((s, v) => s + (v - m) ** 2, 0) / (window - 1));
    return sd > 0 ? (xs[i] - m) / sd : 0;
  });
}

/**
 * Trade the spread: short it when z > entry, long it when z < −entry, close when |z| < exit,
 * and stop out (then wait until |z| < exit before trading again) when |z| > stop.
 * P&L is in log points of the spread per unit position, with `costBp` charged per change in position.
 */
export function backtestZ(spread: number[], z: (number | null)[], entry: number, exit: number, stop: number, costBp = 0) {
  const position: number[] = [];
  const pnl: number[] = [];
  let pos = 0;
  let cum = 0;
  let trades = 0;
  let stops = 0;
  let cooling = false;
  for (let t = 0; t < spread.length; t++) {
    if (t > 0) cum += pos * (spread[t] - spread[t - 1]);
    const zt = z[t];
    let next = pos;
    if (zt !== null) {
      if (cooling && Math.abs(zt) < exit) cooling = false;
      if (pos !== 0 && Math.abs(zt) > stop) {
        next = 0;
        cooling = true;
        stops++;
      } else if (pos !== 0 && Math.abs(zt) < exit) next = 0;
      else if (pos === 0 && !cooling && zt > entry && zt <= stop) next = -1;
      else if (pos === 0 && !cooling && zt < -entry && zt >= -stop) next = 1;
    }
    if (next !== pos) {
      cum -= Math.abs(next - pos) * costBp * 1e-4;
      if (next !== 0) trades++;
      pos = next;
    }
    position.push(pos);
    pnl.push(cum);
  }
  return { position, pnl, trades, stops };
}

/** Half-life of mean reversion from the AR(1) regression Δs_t = a + b·s_{t−1}: ln 2 / −ln(1 + b). */
export function halfLife(spread: number[]): number {
  const x = spread.slice(0, -1);
  const y = spread.slice(1).map((v, i) => v - spread[i]);
  const mx = x.reduce((s, v) => s + v, 0) / x.length;
  const my = y.reduce((s, v) => s + v, 0) / y.length;
  let sxy = 0;
  let sxx = 0;
  for (let i = 0; i < x.length; i++) {
    sxy += (x[i] - mx) * (y[i] - my);
    sxx += (x[i] - mx) ** 2;
  }
  const b = sxy / sxx;
  return b < 0 && b > -1 ? Math.log(2) / -Math.log(1 + b) : Infinity;
}
