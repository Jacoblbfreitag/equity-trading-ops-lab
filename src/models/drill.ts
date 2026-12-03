/**
 * Mental-arithmetic questions of the kind trading and operations numeracy tests use.
 * Each question carries its answer, the tolerance it is marked with, and the working.
 */
import { makeUniform } from './math/rng';

export type DrillKind = 'bp' | 'pnl' | 'split' | 'dividend' | 'vwap' | 'exposure' | 'percent' | 'merger';

export interface DrillQuestion {
  kind: DrillKind;
  prompt: string;
  answer: number;
  tolerance: number;
  unit: string;
  working: string;
}

export const drillKinds: { id: DrillKind; label: string }[] = [
  { id: 'bp', label: 'Basis points' },
  { id: 'pnl', label: 'P&L' },
  { id: 'split', label: 'Splits' },
  { id: 'dividend', label: 'Dividends' },
  { id: 'vwap', label: 'VWAP' },
  { id: 'exposure', label: 'Gross & net' },
  { id: 'percent', label: 'Percentages' },
  { id: 'merger', label: 'Deal spreads' },
];

const money = (x: number) => Math.round(x).toLocaleString('en-US');

export function makeQuestion(kind: DrillKind, seed: number): DrillQuestion {
  const u = makeUniform(seed);
  const pick = <T,>(xs: T[]) => xs[Math.floor(u() * xs.length)];
  switch (kind) {
    case 'bp': {
      const px = pick([20, 40, 50, 80, 100, 125, 200, 250]);
      const cents = pick([1, 2, 4, 5, 10, 20, 25, 50]);
      const bp = (cents / 100 / px) * 1e4;
      return { kind, prompt: `A $${px} stock moves ${cents} cents. How many basis points is that?`, answer: bp, tolerance: Math.max(0.05, bp * 0.01), unit: 'bp', working: `${cents / 100} ÷ ${px} = ${(cents / 100 / px).toFixed(5)} = ${bp.toFixed(2)}bp. Tip: 1bp of $${px} is ${(px / 100).toFixed(2)} cents.` };
    }
    case 'pnl': {
      const qty = pick([5000, 10000, 12000, 25000, 40000, 50000]);
      const move = pick([0.15, 0.2, 0.35, 0.5, 0.8, 1.25, 2]);
      const long = u() < 0.5;
      const up = u() < 0.5;
      const pnl = (long ? 1 : -1) * (up ? 1 : -1) * qty * move;
      return { kind, prompt: `You are ${long ? 'long' : 'short'} ${money(qty)} shares. The stock goes ${up ? 'up' : 'down'} $${move.toFixed(2)}. P&L? (negative for a loss)`, answer: pnl, tolerance: 0.5, unit: '$', working: `${long ? '+' : '−'}${money(qty)} × ${up ? '+' : '−'}${move.toFixed(2)} = ${pnl < 0 ? '−' : ''}$${money(Math.abs(pnl))}.` };
    }
    case 'split': {
      const [n, o] = pick([[2, 1], [3, 1], [4, 1], [3, 2], [1, 10], [1, 5]]);
      const px = pick([60, 90, 120, 150, 240, 300]) / (o > n ? 10 : 1);
      const askQty = u() < 0.5;
      const qty = pick([1000, 3000, 6000, 12000]);
      const answer = askQty ? (qty * n) / o : (px * o) / n;
      return {
        kind,
        prompt: askQty ? `A ${n}-for-${o} split. You held ${money(qty)} shares. How many now?` : `A ${n}-for-${o} split on a stock that closed at ${px}. Theoretical price after the split?`,
        answer,
        tolerance: 0.006,
        unit: askQty ? 'shares' : '',
        working: askQty ? `${money(qty)} × ${n}/${o} = ${money(answer)} shares; the value is unchanged.` : `${px} × ${o}/${n} = ${answer.toFixed(2)}.`,
      };
    }
    case 'dividend': {
      const qty = pick([-20000, -10000, -5000, 5000, 10000, 30000]);
      const div = pick([0.25, 0.4, 0.5, 0.75, 1.2, 2]);
      return {
        kind,
        prompt: `You are ${qty > 0 ? 'long' : 'short'} ${money(Math.abs(qty))} shares going ex a $${div.toFixed(2)} dividend. Dividend cash to you? (negative if you pay)`,
        answer: qty * div,
        tolerance: 0.5,
        unit: '$',
        working: qty > 0 ? `You receive ${money(qty)} × ${div.toFixed(2)} = $${money(qty * div)} (before withholding tax).` : `A short pays the dividend to the lender: −${money(-qty)} × ${div.toFixed(2)} = −$${money(-qty * div)}. The price drop on the ex-date offsets it.`,
      };
    }
    case 'vwap': {
      const p1 = pick([50, 50.1, 50.2, 50.25]);
      const p2 = p1 + pick([0.1, 0.2, 0.3, 0.4]);
      const q1 = pick([1000, 2000, 3000]);
      const q2 = pick([1000, 2000, 3000]);
      const v = (p1 * q1 + p2 * q2) / (q1 + q2);
      return { kind, prompt: `Fills: ${money(q1)} @ ${p1.toFixed(2)} and ${money(q2)} @ ${p2.toFixed(2)}. Average price (VWAP)?`, answer: v, tolerance: 0.006, unit: '', working: `(${p1.toFixed(2)}×${q1} + ${p2.toFixed(2)}×${q2}) / ${q1 + q2} = ${v.toFixed(4)}. It sits closer to the bigger fill.` };
    }
    case 'exposure': {
      const long = pick([40, 60, 80, 100, 120]);
      const short = pick([30, 50, 70, 90, 110]);
      const askGross = u() < 0.5;
      return {
        kind,
        prompt: `$${long}m long and $${short}m short. ${askGross ? 'Gross' : 'Net'} exposure in $m? ${askGross ? '' : '(negative if net short)'}`,
        answer: askGross ? long + short : long - short,
        tolerance: 0.001,
        unit: '$m',
        working: askGross ? `Gross = long + short = ${long} + ${short} = ${long + short}.` : `Net = long − short = ${long} − ${short} = ${long - short}.`,
      };
    }
    case 'percent': {
      const p = pick([3, 5, 7, 8, 12, 15, 25]);
      const adv = pick([400, 800, 1200, 2500, 6000]) * 1000;
      return { kind, prompt: `You may trade ${p}% of a stock's ${money(adv)}-share daily volume. How many shares a day?`, answer: (p / 100) * adv, tolerance: 0.5, unit: 'shares', working: `${money(adv)} × ${p / 100} = ${money((p / 100) * adv)}. Tip: 1% is ${money(adv / 100)}.` };
    }
    case 'merger': {
      const offer = pick([20, 25, 40, 50, 60]);
      const spread = pick([0.5, 1, 1.5, 2, 3]);
      const price = offer - spread;
      return { kind, prompt: `Cash offer $${offer}. Target trades at $${price.toFixed(2)}. Gross spread in % of the price (2 decimals)?`, answer: (spread / price) * 100, tolerance: 0.011, unit: '%', working: `${spread} ÷ ${price.toFixed(2)} = ${((spread / price) * 100).toFixed(2)}%.` };
    }
  }
}

/** Parse a typed answer: allows commas, spaces, "k" and "m" suffixes. */
export function parseAnswer(s: string): number {
  const t = s.trim().toLowerCase().replace(/[, $%]/g, '');
  const m = t.match(/^([-+−]?[0-9]*\.?[0-9]+)([km]?)$/);
  if (!m) return NaN;
  const x = Number(m[1].replace('−', '-'));
  return m[2] === 'k' ? x * 1e3 : m[2] === 'm' ? x * 1e6 : x;
}

export const isCorrect = (q: DrillQuestion, typed: number) => Number.isFinite(typed) && Math.abs(typed - q.answer) <= q.tolerance + 1e-9;
