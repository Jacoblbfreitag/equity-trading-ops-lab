/**
 * Financial statements and earnings: a compact income statement, the ratios people quote,
 * earnings surprises, and how a stock reacts to them.
 */
import { makeGaussian } from './math/rng';

export interface IncomeInputs {
  revenue: number;
  grossMargin: number;
  opexPctRevenue: number;
  interest: number;
  taxRate: number;
  shares: number;
}

export function incomeStatement(x: IncomeInputs) {
  const grossProfit = x.revenue * x.grossMargin;
  const opex = x.revenue * x.opexPctRevenue;
  const ebit = grossProfit - opex;
  const preTax = ebit - x.interest;
  const tax = Math.max(0, preTax) * x.taxRate;
  const netIncome = preTax - tax;
  return {
    grossProfit,
    opex,
    ebit,
    preTax,
    tax,
    netIncome,
    ebitMargin: ebit / x.revenue,
    netMargin: netIncome / x.revenue,
    eps: netIncome / x.shares,
  };
}

/** Price/earnings ratio; undefined for losses. */
export const peRatio = (price: number, eps: number) => (eps > 0 ? price / eps : NaN);

/** Surprise relative to consensus, as a fraction of |consensus|. */
export const surprisePct = (actual: number, consensus: number) => (actual - consensus) / Math.abs(consensus);

/** Standardised unexpected earnings: the surprise in units of analyst disagreement. */
export const sue = (actual: number, consensus: number, dispersion: number) => (actual - consensus) / dispersion;

/**
 * Cumulative abnormal return (in %) from day −5 to day +`days` after an announcement.
 * Day 0 jumps by `jumpPerSue` × SUE; afterwards the price keeps drifting the same way
 * (post-earnings-announcement drift) at `driftPerSue` per day, decaying with a 20-day half-life.
 */
export function reactionPath(o: { sue: number; jumpPerSue: number; driftPerSue: number; noise: number; days: number; seed: number }) {
  const g = makeGaussian(o.seed);
  const xs: number[] = [];
  const car: number[] = [];
  let c = 0;
  for (let d = -5; d <= o.days; d++) {
    if (d === 0) c += o.jumpPerSue * o.sue;
    if (d > 0) c += o.driftPerSue * o.sue * Math.pow(0.5, d / 20);
    c += o.noise * g();
    xs.push(d);
    car.push(c);
  }
  return { days: xs, car };
}
