/**
 * Checks on model input data before it reaches the signals: missing and stale prices,
 * impossible values, unexplained jumps, moves that look like an unadjusted split,
 * and news that arrives after the time the model is meant to have read it.
 */

export type IssueKind = 'missing' | 'non-positive' | 'stale' | 'split-like' | 'jump' | 'zero-volume' | 'look-ahead';

export interface Issue {
  index: number;
  kind: IssueKind;
  detail: string;
}

const splitRatios = [2, 3, 4, 5, 10, 1 / 2, 1 / 3, 1 / 4, 1 / 5, 1 / 10, 3 / 2, 2 / 3];

/** Robust volatility: median absolute deviation × 1.4826 (equals σ for normal data, ignores outliers). */
export function robustSigma(xs: number[]): number {
  if (xs.length === 0) return 0;
  const med = (v: number[]) => {
    const s = v.slice().sort((a, b) => a - b);
    const k = Math.floor(s.length / 2);
    return s.length % 2 ? s[k] : (s[k - 1] + s[k]) / 2;
  };
  const m = med(xs);
  return 1.4826 * med(xs.map((x) => Math.abs(x - m)));
}

export function validateSeries(
  closes: (number | null)[],
  volumes: (number | null)[],
  opts: { jumpSigma: number; staleDays: number; knownActions?: number[] },
): Issue[] {
  const issues: Issue[] = [];
  const rets: number[] = [];
  for (let i = 1; i < closes.length; i++) {
    const a = closes[i - 1];
    const b = closes[i];
    if (a && b && a > 0 && b > 0) rets.push(Math.log(b / a));
  }
  const sigma = robustSigma(rets) || 0.01;
  let run = 1;
  for (let i = 0; i < closes.length; i++) {
    const c = closes[i];
    if (c === null || Number.isNaN(c)) {
      issues.push({ index: i, kind: 'missing', detail: 'No close price' });
      run = 1;
      continue;
    }
    if (c <= 0) issues.push({ index: i, kind: 'non-positive', detail: `Close ${c}` });
    if (volumes[i] === 0) issues.push({ index: i, kind: 'zero-volume', detail: 'Traded volume is zero: halted, suspended or a bad feed?' });
    const prev = i > 0 ? closes[i - 1] : null;
    if (prev !== null && prev === c) {
      run++;
      if (run === opts.staleDays) issues.push({ index: i, kind: 'stale', detail: `Same close ${opts.staleDays} days running` });
    } else run = 1;
    if (prev && prev > 0 && c > 0) {
      const ratio = prev / c;
      const r = Math.log(c / prev);
      const splitLike = splitRatios.find((k) => Math.abs(ratio / k - 1) < 0.03);
      if (splitLike && !(opts.knownActions ?? []).includes(i)) {
        issues.push({ index: i, kind: 'split-like', detail: `Price ratio ${ratio.toFixed(3)} ≈ ${splitLike >= 1 ? `${splitLike}-for-1 split` : `1-for-${Math.round(1 / splitLike)} reverse split`}: not on the corporate-action calendar` });
      } else if (!splitLike && Math.abs(r) > opts.jumpSigma * sigma) {
        issues.push({ index: i, kind: 'jump', detail: `Move of ${(r * 100).toFixed(1)}% is ${(Math.abs(r) / sigma).toFixed(1)}σ: check the news before trusting it` });
      }
    }
  }
  return issues;
}

/** News items stamped after the signal cut-off cannot have been known: using them is look-ahead bias. */
export function lookAhead(news: { id: string; published: number }[], cutoff: number): Issue[] {
  return news
    .map((n, i) => ({ n, i }))
    .filter(({ n }) => n.published > cutoff)
    .map(({ n, i }) => ({ index: i, kind: 'look-ahead' as const, detail: `${n.id} published after the cut-off` }));
}
