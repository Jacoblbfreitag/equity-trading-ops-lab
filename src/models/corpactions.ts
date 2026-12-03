/**
 * Corporate actions and what they do to prices, positions and model inputs:
 * splits, cash dividends (and who pays them on a short), back-adjusting history,
 * and the arithmetic of cash and stock takeovers.
 */

/** A split of `newShares`-for-`oldShares` (2-for-1: 2, 1). A reverse split is e.g. 1-for-10. */
export function applySplit(qty: number, price: number, newShares: number, oldShares: number) {
  const f = newShares / oldShares;
  return { qty: qty * f, price: price / f, value: qty * price, factor: f };
}

/** Theoretical opening price on the ex-date: the cash leaves the company, so the price drops by about the dividend. */
export const exDatePrice = (prevClose: number, dividend: number) => prevClose - dividend;

/**
 * Cash a position gets or owes from a dividend. A short position must pay the dividend to the lender
 * of the shares (a "manufactured" dividend), so the P&L is unchanged by the ex-date price drop.
 */
export function dividendCash(qty: number, dividend: number, withholding = 0) {
  return qty > 0 ? qty * dividend * (1 - withholding) : qty * dividend;
}

/** Multiplicative factor that back-adjusts prices before the ex-date so the return series has no artificial drop. */
export const dividendFactor = (prevClose: number, dividend: number) => 1 - dividend / prevClose;

/**
 * Back-adjust a close series for events at given indices (the event applies from that index on).
 * `factor` < 1 for dividends; for a 2-for-1 split, factor = 1/2.
 */
export function backAdjust(closes: number[], events: { index: number; factor: number }[]) {
  return closes.map((c, i) => events.filter((e) => i < e.index).reduce((v, e) => v * e.factor, c));
}

export const simpleReturns = (xs: number[]) => xs.slice(1).map((x, i) => x / xs[i] - 1);

/**
 * A takeover offer of `cash` per share plus `ratio` acquirer shares per target share.
 * The merger-arbitrage spread is what the market charges for the risk the deal fails.
 */
export function mergerSpread(o: { cash: number; ratio: number; acquirerPrice: number; targetPrice: number; daysToClose: number; fallbackPrice: number }) {
  const offer = o.cash + o.ratio * o.acquirerPrice;
  const spread = offer - o.targetPrice;
  const spreadPct = spread / o.targetPrice;
  const annualised = Math.pow(1 + spreadPct, 365 / Math.max(1, o.daysToClose)) - 1;
  // Implied probability of completion: price = p × offer + (1 − p) × fallback.
  const impliedProb = (o.targetPrice - o.fallbackPrice) / (offer - o.fallbackPrice);
  return { offer, spread, spreadPct, annualised, impliedProb };
}
