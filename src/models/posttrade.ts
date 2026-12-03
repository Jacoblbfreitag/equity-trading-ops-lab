/**
 * Post-trade: matching our trades with the broker's, classifying the breaks,
 * reconciling positions, and settlement dates (T+1 in the US, T+2 in Europe until the EU move to T+1).
 */

export interface Exec {
  id: string;
  ticker: string;
  side: 'B' | 'S';
  qty: number;
  price: number;
}

export type BreakKind = 'matched' | 'missing at broker' | 'missing internally' | 'side' | 'quantity' | 'price' | 'ticker';

export interface ReconRow {
  id: string;
  ours?: Exec;
  theirs?: Exec;
  status: BreakKind;
  impact: number;
}

/** Match by execution id, then compare the fields. `priceTol` is an absolute tolerance per share. */
export function reconcile(ours: Exec[], theirs: Exec[], priceTol = 0.0001): ReconRow[] {
  const ids = [...new Set([...ours.map((e) => e.id), ...theirs.map((e) => e.id)])];
  return ids.map((id) => {
    const a = ours.find((e) => e.id === id);
    const b = theirs.find((e) => e.id === id);
    const signed = (e: Exec) => (e.side === 'B' ? 1 : -1) * e.qty;
    if (a && !b) return { id, ours: a, status: 'missing at broker', impact: a.qty * a.price };
    if (!a && b) return { id, theirs: b, status: 'missing internally', impact: b.qty * b.price };
    const x = a!;
    const y = b!;
    let status: BreakKind = 'matched';
    let impact = 0;
    if (x.ticker !== y.ticker) status = 'ticker';
    else if (x.side !== y.side) status = 'side';
    else if (x.qty !== y.qty) status = 'quantity';
    else if (Math.abs(x.price - y.price) > priceTol) status = 'price';
    if (status === 'side' || status === 'quantity') impact = Math.abs(signed(x) - signed(y)) * x.price;
    if (status === 'price') impact = Math.abs(x.price - y.price) * x.qty;
    if (status === 'ticker') impact = x.qty * x.price;
    return { id, ours: x, theirs: y, status, impact };
  });
}

/** Expected end-of-day position per ticker from the start position plus the day's executions. */
export function positionsFrom(start: Record<string, number>, execs: Exec[]) {
  const out = { ...start };
  for (const e of execs) out[e.ticker] = (out[e.ticker] ?? 0) + (e.side === 'B' ? e.qty : -e.qty);
  return out;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

export function addBusinessDays(date: string, n: number, holidays: string[] = []) {
  const d = new Date(date + 'T00:00:00Z');
  let left = n;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6 && !holidays.includes(iso(d))) left--;
  }
  return iso(d);
}

/** Settlement cycle by market. US and Canada moved to T+1 in May 2024; the EU, UK and Switzerland plan T+1 from 11 October 2027. */
export function settlementLag(market: 'US' | 'EU' | 'UK' | 'JP', tradeDate: string) {
  if (market === 'US') return 1;
  if ((market === 'EU' || market === 'UK') && tradeDate >= '2027-10-11') return 1;
  return 2;
}

export const settlementDate = (market: 'US' | 'EU' | 'UK' | 'JP', tradeDate: string, holidays: string[] = []) =>
  addBusinessDays(tradeDate, settlementLag(market, tradeDate), holidays);
