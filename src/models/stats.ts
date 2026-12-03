/** Small statistics helpers. */
export const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

export function std(xs: number[]): number {
  const m = mean(xs);
  return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
}

export function correlation(xs: number[], ys: number[]): number {
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0, sxx = 0, syy = 0;
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
    syy += (ys[i] - my) ** 2;
  }
  return sxy / Math.sqrt(sxx * syy);
}

/** Ordinary least squares y = a + b·x: the slope b is the "beta" of y to x. */
export function olsLine(xs: number[], ys: number[]): { alpha: number; beta: number; r2: number } {
  const mx = mean(xs);
  const my = mean(ys);
  let sxy = 0, sxx = 0;
  for (let i = 0; i < xs.length; i++) {
    sxy += (xs[i] - mx) * (ys[i] - my);
    sxx += (xs[i] - mx) ** 2;
  }
  const beta = sxy / sxx;
  return { alpha: my - beta * mx, beta, r2: correlation(xs, ys) ** 2 };
}
