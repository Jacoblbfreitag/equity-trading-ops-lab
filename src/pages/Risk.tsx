import { useState } from 'react';
import { Chart, palette } from '../components/Chart';
import { TexBlock } from '../components/Formula';
import { Playground, Slider, Stats } from '../components/Controls';
import { CodeRef, Example, InPlainWords, InterviewCorner, LessonFooter, LessonHeader, Note, OnTheJob, Quiz, Section, Symbols, Takeaways, Term, TryThis } from '../components/Lesson';
import { stockByTicker } from '../data/universe';
import { checkLimits, exposures, factorVaR, unintended, type Limits, type Position } from '../models/risk';

/** Fixed, illustrative FX rates to USD so the whole book is in one currency. */
const toUsd: Record<string, number> = { USD: 1, EUR: 1.16, DKK: 0.155, SEK: 0.105, JPY: 0.0067 };
const book: { ticker: string; qty: number }[] = [
  { ticker: 'SILX', qty: 60_000 },
  { ticker: 'CLDW', qty: -110_000 },
  { ticker: 'MDTC', qty: 70_000 },
  { ticker: 'PHRX', qty: -60_000 },
  { ticker: 'GRNB', qty: 150_000 },
  { ticker: 'NRDB', qty: -520_000 },
  { ticker: 'PETR', qty: -40_000 },
  { ticker: 'VOLT', qty: 180_000 },
  { ticker: 'KRNE', qty: -90_000 },
];
const usd = (x: number) => `${x < 0 ? '−' : ''}$${(Math.abs(x) / 1e6).toFixed(2)}m`;
const usdk = (x: number) => `${x < 0 ? '−' : ''}$${Math.round(Math.abs(x) / 1000).toLocaleString('en-US')}k`;

export default function Risk() {
  const [mkt, setMkt] = useState(0.8);
  const [techShock, setTechShock] = useState(0);
  const [phrxNews, setPhrxNews] = useState(0);
  const [doubleFill, setDoubleFill] = useState(false);
  const [missedCover, setMissedCover] = useState(false);
  const [lim, setLim] = useState<Limits>({ gross: 60e6, net: 5e6, betaNet: 5e6, sectorNet: 4e6, singleName: 11e6, liquidityDays: 1 });
  const setL = (k: keyof Limits) => (v: number) => setLim((l) => ({ ...l, [k]: v }));

  const positions: Position[] = book.map(({ ticker, qty }) => {
    const s = stockByTicker(ticker);
    const prevClose = s.price * toUsd[s.ccy];
    const move = s.beta * (mkt / 100) + (s.sector === 'Technology' ? techShock / 100 : 0) + (ticker === 'PHRX' ? phrxNews / 100 : 0);
    let q = qty;
    let target = qty;
    if (doubleFill && ticker === 'CLDW') q = 2 * qty;
    if (missedCover && ticker === 'PETR') target = 0;
    return { ticker, sector: s.sector, qty: q, target, price: prevClose * (1 + move), prevClose, beta: s.beta, idioVol: s.idioVol, adv: s.adv };
  });
  const e = exposures(positions);
  const v = factorVaR(positions, 0.011);
  const breaches = checkLimits(positions, lim);
  const wrong = unintended(positions, 0);
  const pnlMarket = positions.reduce((s, p) => s + p.qty * p.prevClose * p.beta * (mkt / 100), 0);
  const pnlTech = positions.reduce((s, p) => s + (p.sector === 'Technology' ? p.qty * p.prevClose * (techShock / 100) : 0), 0);
  const pnlStock = positions.reduce((s, p) => s + (p.ticker === 'PHRX' ? p.qty * p.prevClose * (phrxNews / 100) : 0), 0);
  const sectors = Object.entries(e.sectors);

  return (
    <article>
      <LessonHeader id="risk" />

      <Section title="1. Gross, net and beta">
        <InPlainWords>
          A market-neutral fund is long some stocks and short others. Two numbers describe the book: how much money is at
          work (<Term name="Gross exposure">gross</Term> = long + short) and how much it depends on the market going up or down
          (<Term name="Net exposure">net</Term> = long − short). But a dollar of a volatile tech stock moves more with the
          market than a dollar of a drug maker, so risk teams scale each position by its <Term name="Beta">beta</Term>. A book
          can have zero dollar net and still be heavily short the market. The <Term name="Beta-adjusted exposure">beta-adjusted
          net</Term> is the number that matters for being <Term name="Market neutral">market neutral</Term>.
        </InPlainWords>
        <TexBlock>{String.raw`G = \sum_i |MV_i|, \qquad N = \sum_i MV_i, \qquad N_\beta = \sum_i \beta_i\, MV_i, \qquad MV_i = q_i \, p_i`}</TexBlock>
        <Symbols items={[[String.raw`q_i`, 'shares held (negative if short)'], [String.raw`p_i`, 'price in USD'], [String.raw`\beta_i`, 'the stock’s sensitivity to the market']]} />
      </Section>

      <Section title="2. The intraday risk screen">
        <p>
          A nine-stock long/short book across the US and Europe, converted to USD. Move the market, hit a sector, put news on
          one stock, or break something, and watch the exposures, the P&amp;L and the limits.
        </p>
        <Playground
          controls={
            <>
              <Slider label="Market move today" value={mkt} min={-4} max={4} step={0.1} onChange={setMkt} format={(x) => `${x > 0 ? '+' : ''}${x.toFixed(1)}%`} />
              <Slider label="Extra move in Technology" value={techShock} min={-6} max={6} step={0.25} onChange={setTechShock} format={(x) => `${x > 0 ? '+' : ''}${x.toFixed(2)}%`} />
              <Slider label="PHRX news (stock-specific)" value={phrxNews} min={-20} max={20} step={1} onChange={setPhrxNews} format={(x) => `${x > 0 ? '+' : ''}${x}%`} />
              <label className="slider"><span className="slider-head"><span>CLDW sell order filled twice</span><input type="checkbox" checked={doubleFill} onChange={(ev) => setDoubleFill(ev.target.checked)} /></span></label>
              <label className="slider"><span className="slider-head"><span>PETR signal went to zero, but the buy-back never sent</span><input type="checkbox" checked={missedCover} onChange={(ev) => setMissedCover(ev.target.checked)} /></span></label>
              <Slider label="Gross limit" value={lim.gross} min={20e6} max={60e6} step={1e6} onChange={setL('gross')} format={usd} />
              <Slider label="Net and beta-net limit (±)" value={lim.betaNet} min={1e6} max={8e6} step={0.5e6} onChange={(x) => setLim((l) => ({ ...l, net: x, betaNet: x }))} format={usd} />
              <Slider label="Sector net limit (±)" value={lim.sectorNet} min={1e6} max={8e6} step={0.5e6} onChange={setL('sectorNet')} format={usd} />
              <Slider label="Single-name limit (±)" value={lim.singleName} min={2e6} max={15e6} step={0.5e6} onChange={setL('singleName')} format={usd} />
            </>
          }
        >
          <Stats
            items={[
              { label: 'Gross', value: usd(e.gross), hint: `long ${usd(e.long)} / short ${usd(e.short)}` },
              { label: 'Net', value: usd(e.net) },
              { label: 'Beta-adjusted net', value: usd(e.betaNet) },
              { label: 'P&L today', value: usdk(e.pnl), hint: `99% 1-day VaR ${usdk(v.var)}` },
            ]}
          />
          <Chart
            height={260}
            data={[{ x: sectors.map(([s]) => s), y: sectors.map(([, x]) => x / 1e6), type: 'bar', name: 'Sector net ($m)', marker: { color: sectors.map(([, x]) => (Math.abs(x) > lim.sectorNet ? palette[3] : palette[0])) } }]}
            layout={{ showlegend: false, shapes: [lim.sectorNet, -lim.sectorNet].map((y) => ({ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: y / 1e6, y1: y / 1e6, line: { dash: 'dot', color: '#c2453c' } })) }}
            y="Net exposure ($m)"
          />
          <ul className="check-list">
            {breaches.length === 0 ? <li className="ok">✓ Within all limits</li> : breaches.map((b) => <li key={b.what} className="bad">{b.level === 'breach' ? '🔴 Breach' : '🟠 Near limit'}: {b.what} {b.what.includes('days') ? `${b.value.toFixed(2)} days` : usd(b.value)} vs limit {b.what.includes('days') ? `${b.limit} day` : usd(b.limit)}</li>)}
            {wrong.map((w) => <li key={w.ticker} className="bad">⚠ <Term name="Unintended position">Unintended position</Term>: {w.ticker} holds {w.qty.toLocaleString('en-US')} vs target {w.target.toLocaleString('en-US')} ({usd(w.value)} difference)</li>)}
          </ul>
        </Playground>
        <TryThis
          items={[
            'With no shocks, the dollar net is small but look at beta-adjusted net. Which way is the book really tilted, and why? (Look at the betas of the longs and the shorts.)',
            'Move the market −3%. The P&L is almost all from the beta tilt, not from stock picking.',
            'Tick “filled twice”. The book is suddenly short an extra $6.8m of CLDW: a single-name and a sector breach. This is the classic unintended position.',
            'Tick the PETR case. Nothing breaches a limit, yet it is wrong: the strategy wanted zero. Only comparing positions with targets catches it.',
          ]}
        />
        <CodeRef file="src/models/risk.ts">exposures(), factorVaR(), checkLimits() and unintended().</CodeRef>
      </Section>

      <Section title="3. P&L explain">
        <p>
          When P&amp;L is unusual, the first question is always “why?”. Splitting it into market, sector and stock-specific
          parts (a simple <Term name="P&L explain">P&amp;L explain</Term>) usually answers it in a minute.
        </p>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Source</th><th>P&amp;L</th></tr></thead>
            <tbody>
              <tr><td>Market (beta × market move)</td><td className={pnlMarket >= 0 ? 'pos' : 'neg'}>{usdk(pnlMarket)}</td></tr>
              <tr><td>Technology sector move</td><td className={pnlTech >= 0 ? 'pos' : 'neg'}>{usdk(pnlTech)}</td></tr>
              <tr><td>PHRX stock-specific</td><td className={pnlStock >= 0 ? 'pos' : 'neg'}>{usdk(pnlStock)}</td></tr>
              <tr><td><strong>Total</strong></td><td><strong>{usdk(e.pnl)}</strong></td></tr>
            </tbody>
          </table>
        </div>
        <Example>
          Positions are held from yesterday, so P&amp;L = Σ q × (price − previous close). Short 60,000 PHRX (about $110 a share
          in USD) and the stock falls 10% on news: +60,000 × $11 = +$660k. The 99% <Term name="VaR">VaR</Term> here assumes a 1.1%
          daily market move and each stock’s own volatility; a single news event can exceed it, which is why event risk
          (Module 9) is screened separately.
        </Example>
        <Note title="Liquidity">
          A limit on <Term name="Days to liquidate">days to liquidate</Term> stops the book from holding more of a stock than
          it can exit quickly: at 10% of <Term name="ADV">ADV</Term>, 180,000 VOLT shares take 180,000 / 240,000 = 0.75 days.
        </Note>
        <OnTheJob>
          “Perform intraday P&amp;L and risk monitoring (exposure, limits, unintended positions) and escalate issues quickly”
          is this screen. A good escalation is short and complete: “Strategy X is short an extra 110k CLDW ($6.8m) since
          14:02 from a double fill at broker Y; it breaches the single-name limit; I have paused CLDW; proposal: buy back 110k
          via VWAP to the close.”
        </OnTheJob>
      </Section>

      <Takeaways
        items={[
          'Gross = long + short; net = long − short; beta-adjusted net is the market exposure that matters.',
          'Check exposures against gross, net, sector, single-name and liquidity limits, all day.',
          'Unintended positions (double fills, missed orders, missed corporate actions) are found by comparing positions with targets.',
          'Explain P&L by source: market, sector, stock-specific, trading.',
          'Escalate with numbers, a cause and a proposed action.',
        ]}
      />
      <InterviewCorner id="risk" />
      <Quiz
        questions={[
          {
            q: 'Long $50m with beta 0.8, short $40m with beta 1.2. Beta-adjusted net is…',
            options: ['+$10m', '−$8m', '+$2m', '$0'],
            answer: 1,
            why: '0.8 × 50 − 1.2 × 40 = 40 − 48 = −8: net long in dollars, short the market in beta terms.',
          },
          {
            q: 'You are short 20,000 shares; the stock rises $1.50. P&L?',
            options: ['+$30,000', '−$30,000', '−$3,000', '+$3,000'],
            answer: 1,
            why: '−20,000 × 1.50 = −$30,000.',
          },
          {
            q: 'Which is most likely to create an unintended position?',
            options: ['A stock rising 3%', 'An order filled twice because a cancel was not acknowledged', 'A wide spread', 'High volume'],
            answer: 1,
            why: 'Price moves change P&L, not positions. A fill you did not intend changes the position itself.',
          },
        ]}
      />
      <LessonFooter id="risk" />
    </article>
  );
}
