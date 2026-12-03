/**
 * Equity market structure: a limit order book with price–time priority,
 * walking the book with a market order, spreads in basis points, and the
 * opening/closing auction uncross.
 */

export type Side = 'buy' | 'sell';

export interface BookOrder {
  id: number;
  trader: string;
  side: Side;
  price: number;
  qty: number;
  /** Arrival sequence: earlier = higher priority at the same price. */
  time: number;
}

export interface Fill {
  buyer: string;
  seller: string;
  price: number;
  qty: number;
  aggressor: string;
}

const byPriority = (side: Side) => (a: BookOrder, b: BookOrder) =>
  side === 'buy' ? b.price - a.price || a.time - b.time : a.price - b.price || a.time - b.time;

export const bids = (book: BookOrder[]) => book.filter((o) => o.side === 'buy').sort(byPriority('buy'));
export const asks = (book: BookOrder[]) => book.filter((o) => o.side === 'sell').sort(byPriority('sell'));

export function bestBidAsk(book: BookOrder[]): { bid?: BookOrder; ask?: BookOrder } {
  return { bid: bids(book)[0], ask: asks(book)[0] };
}

/**
 * Add a limit order. If it crosses the opposite side it trades against resting orders
 * in price–time priority, always at the resting order's price; any remainder rests.
 */
export function addLimit(book: BookOrder[], order: BookOrder): { book: BookOrder[]; fills: Fill[] } {
  let remaining = order.qty;
  const fills: Fill[] = [];
  const next = book.map((o) => ({ ...o }));
  const opposite = order.side === 'buy' ? asks(next) : bids(next);
  for (const resting of opposite) {
    if (remaining <= 0) break;
    const crosses = order.side === 'buy' ? resting.price <= order.price : resting.price >= order.price;
    if (!crosses) break;
    const q = Math.min(remaining, resting.qty);
    fills.push({
      buyer: order.side === 'buy' ? order.trader : resting.trader,
      seller: order.side === 'sell' ? order.trader : resting.trader,
      price: resting.price,
      qty: q,
      aggressor: order.trader,
    });
    resting.qty -= q;
    remaining -= q;
  }
  const left = next.filter((o) => o.qty > 0);
  if (remaining > 0) left.push({ ...order, qty: remaining });
  return { book: left, fills };
}

/** Cancel a resting order by id. */
export const cancel = (book: BookOrder[], id: number) => book.filter((o) => o.id !== id);

/**
 * Walk the book with a market order of `qty` shares against price levels.
 * Returns the average price, how much was filled and the cost vs the touch in bp.
 */
export function walkBook(levels: { price: number; qty: number }[], qty: number) {
  let left = qty;
  let notional = 0;
  for (const l of levels) {
    if (left <= 0) break;
    const q = Math.min(left, l.qty);
    notional += q * l.price;
    left -= q;
  }
  const filled = qty - left;
  const avg = filled > 0 ? notional / filled : NaN;
  const touch = levels[0]?.price ?? NaN;
  return { filled, avg, costBp: filled > 0 ? (Math.abs(avg - touch) / touch) * 1e4 : 0, unfilled: left };
}

/** Quoted spread in basis points of the mid. */
export const spreadBp = (bid: number, ask: number) => ((ask - bid) / ((ask + bid) / 2)) * 1e4;

/**
 * The auction uncross: choose the price that executes the most shares.
 * Ties are broken by the smallest imbalance, then by closeness to the reference price
 * (the rule most European exchanges publish, simplified).
 */
export function uncross(orders: { side: Side; price: number; qty: number }[], refPrice: number) {
  const prices = [...new Set(orders.map((o) => o.price))].sort((a, b) => a - b);
  let best = { price: refPrice, volume: 0, imbalance: 0, buyQty: 0, sellQty: 0 };
  for (const p of prices) {
    const buyQty = orders.filter((o) => o.side === 'buy' && o.price >= p).reduce((s, o) => s + o.qty, 0);
    const sellQty = orders.filter((o) => o.side === 'sell' && o.price <= p).reduce((s, o) => s + o.qty, 0);
    const volume = Math.min(buyQty, sellQty);
    const imbalance = buyQty - sellQty;
    const better =
      volume > best.volume ||
      (volume === best.volume && volume > 0 && Math.abs(imbalance) < Math.abs(best.imbalance)) ||
      (volume === best.volume && volume > 0 && Math.abs(imbalance) === Math.abs(best.imbalance) && Math.abs(p - refPrice) < Math.abs(best.price - refPrice));
    if (better) best = { price: p, volume, imbalance, buyQty, sellQty };
  }
  return best;
}

/** Supply and demand curves for the auction chart. */
export function auctionCurves(orders: { side: Side; price: number; qty: number }[], grid: number[]) {
  return {
    demand: grid.map((p) => orders.filter((o) => o.side === 'buy' && o.price >= p).reduce((s, o) => s + o.qty, 0)),
    supply: grid.map((p) => orders.filter((o) => o.side === 'sell' && o.price <= p).reduce((s, o) => s + o.qty, 0)),
  };
}

/** Continuous-trading hours in Copenhagen time (CET, winter), in minutes after midnight. Simplified. */
export const sessions = [
  { region: 'Asia (Tokyo)', open: 60, close: 450, note: 'Lunch break 04:30–05:30 CET; closes 15:30 local' },
  { region: 'Europe', open: 540, close: 1050, note: 'Opening auction to 09:00, closing auction 17:30–17:35' },
  { region: 'US', open: 930, close: 1320, note: '09:30–16:00 New York; closing cross at 16:00' },
];

export const hhmm = (m: number) => `${String(Math.floor(m / 60) % 24).padStart(2, '0')}:${String(Math.round(m % 60)).padStart(2, '0')}`;
