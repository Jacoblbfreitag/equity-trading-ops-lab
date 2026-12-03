/**
 * Intraday P&L and risk on a long/short equity book: gross, net and beta-adjusted exposure,
 * sector nets, concentration, a one-factor VaR, limit checks and unintended positions.
 */

export interface Position {
  ticker: string;
  sector: string;
  /** Shares held (negative = short). */
  qty: number;
  /** Shares the strategy intends to hold. */
  target: number;
  price: number;
  prevClose: number;
  beta: number;
  /** Daily idiosyncratic volatility as a fraction. */
  idioVol: number;
  /** Average daily volume in shares. */
  adv: number;
}

export interface Limits {
  gross: number;
  net: number;
  betaNet: number;
  sectorNet: number;
  singleName: number;
  /** Max days to exit a position at the given participation rate. */
  liquidityDays: number;
}

export function exposures(ps: Position[]) {
  const mv = ps.map((p) => p.qty * p.price);
  const long = mv.filter((v) => v > 0).reduce((s, v) => s + v, 0);
  const short = -mv.filter((v) => v < 0).reduce((s, v) => s + v, 0);
  const gross = long + short;
  const net = long - short;
  const betaNet = ps.reduce((s, p, i) => s + p.beta * mv[i], 0);
  const sectors: Record<string, number> = {};
  ps.forEach((p, i) => (sectors[p.sector] = (sectors[p.sector] ?? 0) + mv[i]));
  const largest = ps.map((p, i) => ({ ticker: p.ticker, mv: mv[i] })).sort((a, b) => Math.abs(b.mv) - Math.abs(a.mv))[0];
  const pnl = ps.reduce((s, p) => s + p.qty * (p.price - p.prevClose), 0);
  return { long, short, gross, net, betaNet, sectors, largest, pnl };
}

/** One-factor parametric VaR (in money): market risk from the beta-adjusted net plus diversifiable stock-specific risk. */
export function factorVaR(ps: Position[], marketVol: number, z = 2.326) {
  const betaNet = ps.reduce((s, p) => s + p.beta * p.qty * p.price, 0);
  const idio = ps.reduce((s, p) => s + (p.qty * p.price * p.idioVol) ** 2, 0);
  const sigma = Math.sqrt((betaNet * marketVol) ** 2 + idio);
  return { sigma, var: z * sigma, marketShare: (betaNet * marketVol) ** 2 / (sigma * sigma || 1) };
}

export const daysToLiquidate = (qty: number, adv: number, participation: number) => Math.abs(qty) / (adv * participation);

export interface Breach {
  what: string;
  value: number;
  limit: number;
  level: 'warn' | 'breach';
}

/** Compare exposures with limits. A warning fires at 90% of a limit, a breach above 100%. */
export function checkLimits(ps: Position[], l: Limits, participation = 0.1): Breach[] {
  const e = exposures(ps);
  const out: Breach[] = [];
  const test = (what: string, value: number, limit: number) => {
    const u = Math.abs(value) / limit;
    if (u > 1) out.push({ what, value, limit, level: 'breach' });
    else if (u > 0.9) out.push({ what, value, limit, level: 'warn' });
  };
  test('Gross exposure', e.gross, l.gross);
  test('Net exposure', e.net, l.net);
  test('Beta-adjusted net', e.betaNet, l.betaNet);
  for (const [s, v] of Object.entries(e.sectors)) test(`${s} net`, v, l.sectorNet);
  for (const p of ps) {
    test(`${p.ticker} position`, p.qty * p.price, l.singleName);
    test(`${p.ticker} days to exit`, daysToLiquidate(p.qty, p.adv, participation), l.liquidityDays);
  }
  return out;
}

/** Positions that differ from what the strategy intends by more than `tolerance` shares (or have the wrong sign). */
export function unintended(ps: Position[], tolerance = 0) {
  return ps
    .filter((p) => Math.abs(p.qty - p.target) > tolerance || Math.sign(p.qty) * Math.sign(p.target) === -1)
    .map((p) => ({ ticker: p.ticker, qty: p.qty, target: p.target, diff: p.qty - p.target, value: (p.qty - p.target) * p.price }));
}
