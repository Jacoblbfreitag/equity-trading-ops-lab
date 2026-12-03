import { useState } from 'react';
import { Chart, line } from '../components/Chart';
import { TexBlock } from '../components/Formula';
import { Playground, Slider, Stats } from '../components/Controls';
import { CodeRef, Example, InPlainWords, InterviewCorner, LessonFooter, LessonHeader, Note, OnTheJob, Quiz, Section, Symbols, Takeaways, Term, TryThis } from '../components/Lesson';
import { addLimit, asks, auctionCurves, bestBidAsk, bids, spreadBp, uncross, walkBook, type BookOrder, type Fill, type Side } from '../models/market';

const startBook: BookOrder[] = [
  { id: 1, trader: 'MM1', side: 'buy', price: 50.0, qty: 1200, time: 1 },
  { id: 2, trader: 'Fund A', side: 'buy', price: 49.99, qty: 3000, time: 2 },
  { id: 3, trader: 'MM2', side: 'buy', price: 50.0, qty: 800, time: 3 },
  { id: 4, trader: 'Fund B', side: 'buy', price: 49.97, qty: 5000, time: 4 },
  { id: 5, trader: 'MM1', side: 'sell', price: 50.02, qty: 1000, time: 5 },
  { id: 6, trader: 'MM2', side: 'sell', price: 50.03, qty: 1500, time: 6 },
  { id: 7, trader: 'Fund C', side: 'sell', price: 50.05, qty: 4000, time: 7 },
  { id: 8, trader: 'MM3', side: 'sell', price: 50.02, qty: 600, time: 8 },
];

const levels = (orders: BookOrder[]) => {
  const m = new Map<number, number>();
  orders.forEach((o) => m.set(o.price, (m.get(o.price) ?? 0) + o.qty));
  return [...m.entries()].map(([price, qty]) => ({ price, qty }));
};

const auctionBase: { side: Side; price: number; qty: number }[] = [
  { side: 'buy', price: 100.4, qty: 20000 }, { side: 'buy', price: 100.2, qty: 35000 }, { side: 'buy', price: 100.0, qty: 50000 }, { side: 'buy', price: 99.8, qty: 40000 }, { side: 'buy', price: 99.6, qty: 30000 },
  { side: 'sell', price: 99.6, qty: 25000 }, { side: 'sell', price: 99.8, qty: 35000 }, { side: 'sell', price: 100.0, qty: 45000 }, { side: 'sell', price: 100.2, qty: 45000 }, { side: 'sell', price: 100.4, qty: 40000 },
];

export default function Market() {
  // ── Order book ──
  const [book, setBook] = useState<BookOrder[]>(startBook);
  const [log, setLog] = useState<Fill[]>([]);
  const [side, setSide] = useState<Side>('buy');
  const [price, setPrice] = useState(50.02);
  const [qty, setQty] = useState(1000);
  const [nextId, setNextId] = useState(100);
  const { bid, ask } = bestBidAsk(book);
  const submit = (marketable: boolean) => {
    const px = marketable ? (side === 'buy' ? 1e9 : 0) : price;
    const r = addLimit(book, { id: nextId, trader: 'You', side, price: px, qty, time: nextId });
    // A market order never rests: drop any unfilled remainder.
    setBook(marketable ? r.book.filter((o) => o.id !== nextId) : r.book);
    setLog((l) => [...r.fills, ...l].slice(0, 30));
    setNextId((n) => n + 1);
  };

  // ── Walking the book ──
  const [walkQty, setWalkQty] = useState(3000);
  const askLevels = levels(asks(book)).sort((a, b) => a.price - b.price);
  const walk = walkBook(askLevels, walkQty);

  // ── Auction ──
  const [moc, setMoc] = useState(0);
  const orders = [...auctionBase, ...(moc !== 0 ? [{ side: (moc > 0 ? 'buy' : 'sell') as Side, price: moc > 0 ? 1e6 : 0, qty: Math.abs(moc) }] : [])];
  const res = uncross(orders, 100.0);
  const grid = Array.from({ length: 11 }, (_, i) => Math.round((99.5 + i * 0.1) * 100) / 100);
  const curves = auctionCurves(orders, grid);

  return (
    <article>
      <LessonHeader id="market" />

      <Section title="1. The order book">
        <InPlainWords>
          A stock exchange is a list of people waiting to trade. Buyers say the most they will pay (bids), sellers the least
          they will accept (asks). That list is the <Term name="Limit order book">order book</Term>. When a new order arrives
          that is willing to pay the lowest ask, a trade happens. If several orders wait at the same price, the one that came
          first trades first: <Term name="Price–time priority">price–time priority</Term>. Everything an algorithm does, it does
          by adding and cancelling orders in books like this one.
        </InPlainWords>
        <div className="picture">
          <span>{bid ? `${bid.price.toFixed(2)}` : '—'} / {ask ? `${ask.price.toFixed(2)}` : '—'}</span>
          <small>{bid && ask ? `spread ${(ask.price - bid.price).toFixed(2)} = ${spreadBp(bid.price, ask.price).toFixed(1)}bp` : 'one side is empty'}</small>
        </div>
        <div className="book">
          <div>
            <h3>Bids (buyers)</h3>
            <table className="data"><thead><tr><th>Who</th><th>Qty</th><th>Price</th></tr></thead>
              <tbody>{bids(book).map((o, i) => <tr key={o.id} className={i === 0 ? 'best' : ''}><td>{o.trader}</td><td>{o.qty.toLocaleString('en-US')}</td><td>{o.price.toFixed(2)}</td></tr>)}</tbody>
            </table>
          </div>
          <div>
            <h3>Asks (sellers)</h3>
            <table className="data"><thead><tr><th>Price</th><th>Qty</th><th>Who</th></tr></thead>
              <tbody>{asks(book).map((o, i) => <tr key={o.id} className={i === 0 ? 'best' : ''}><td>{o.price.toFixed(2)}</td><td>{o.qty.toLocaleString('en-US')}</td><td>{o.trader}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
        <div className="form-grid" style={{ marginTop: 12 }}>
          <label>Side<select value={side} onChange={(e) => setSide(e.target.value as Side)}><option value="buy">Buy</option><option value="sell">Sell</option></select></label>
          <label>Limit price<input type="number" step="0.01" value={price} onChange={(e) => setPrice(Number(e.target.value))} /></label>
          <label>Quantity<input type="number" step="100" value={qty} onChange={(e) => setQty(Math.max(1, Number(e.target.value)))} /></label>
        </div>
        <div className="sector-picker">
          <button type="button" className="button" onClick={() => submit(false)}>Send limit order</button>
          <button type="button" className="button" onClick={() => submit(true)}>Send market order</button>
          <button type="button" className="link-button" onClick={() => { setBook(startBook); setLog([]); }}>Reset book</button>
        </div>
        <div className="log">
          {log.length === 0 ? <div className="muted">No trades yet. Send an order that crosses the spread.</div> : log.map((f, i) => <div key={i} className="done">{f.buyer} buys {f.qty.toLocaleString('en-US')} from {f.seller} @ {f.price.toFixed(2)} {f.aggressor === 'You' ? '(you were the aggressor)' : ''}</div>)}
        </div>
        <TryThis
          items={[
            'Buy 1,500 at 50.02. Who sells to you first, MM1 or MM3? Why?',
            'Buy 1,000 at 50.01. Nothing trades: your order now rests as the best bid, and the spread narrows to one cent.',
            'Send a market order to sell 6,000. Watch it sweep through three price levels.',
          ]}
        />
        <CodeRef file="src/models/market.ts">addLimit() is the matching engine; bids() and asks() sort by price, then time.</CodeRef>
      </Section>

      <Section title="2. Spread, depth and the cost of trading now">
        <p>
          The <Term name="Spread">spread</Term> is what you pay for immediacy. For a big order, depth matters more: a{' '}
          <Term name="Market order">market order</Term> walks up the book until it is filled, and every level costs more.
        </p>
        <TexBlock>{String.raw`\text{spread (bp)} = \frac{a - b}{(a + b)/2} \times 10^4 \qquad \text{cost (bp)} = \frac{\bar p - a}{a}\times 10^4`}</TexBlock>
        <Symbols items={[[String.raw`a, b`, 'best ask and best bid'], [String.raw`\bar p`, 'average price paid by the market buy order'], [String.raw`10^4`, 'converts a fraction to basis points (1bp = 0.01%)']]} />
        <Playground controls={<Slider label="Market buy (shares)" value={walkQty} min={100} max={8000} step={100} onChange={setWalkQty} format={(v) => v.toLocaleString('en-US')} />}>
          <Stats
            items={[
              { label: 'Filled', value: walk.filled.toLocaleString('en-US'), hint: walk.unfilled > 0 ? `${walk.unfilled.toLocaleString('en-US')} left: the book ran out` : 'fully filled' },
              { label: 'Average price', value: Number.isFinite(walk.avg) ? walk.avg.toFixed(4) : '—' },
              { label: 'Cost vs best ask', value: `${walk.costBp.toFixed(1)}bp` },
            ]}
          />
        </Playground>
        <Example>
          Bid 50.00, ask 50.02: the spread is 0.02 / 50.01 = 4.0bp. Buying 3,000 shares when 1,600 are offered at 50.02 and
          1,500 at 50.03 costs (1,600 × 50.02 + 1,400 × 50.03) / 3,000 = 50.0247, about 0.9bp above the ask. On a $150,000
          order that is $14. Small, but a fund doing this a hundred thousand times a day lives or dies by it.
        </Example>
        <Note title="Tick sizes, lit and dark">
          Prices move in <Term name="Tick size">ticks</Term>: one cent in the US, a price-dependent tick in Europe. Liquid
          stocks often trade at a one-tick spread, so the cost of trading is set by the tick and the queue. Not all trading is
          visible: <Term name="Dark pool">dark pools</Term> and broker crossing let large orders trade without showing them,
          and a big share of European volume happens in auctions.
        </Note>
      </Section>

      <Section title="3. The closing auction">
        <InPlainWords>
          For a few minutes at the end of the day the exchange stops matching and only collects orders. Then it picks the
          single price at which the most shares can change hands and executes everything at once: the{' '}
          <Term name="Uncross">uncross</Term>. That price is the official close: it values funds, sets index levels and marks
          your P&amp;L. Index funds trade almost only here, so the <Term name="Closing auction">closing auction</Term> can be a
          quarter of the day’s volume.
        </InPlainWords>
        <Playground controls={<Slider label="Market-on-close imbalance (+ buy / − sell)" value={moc} min={-60000} max={60000} step={5000} onChange={setMoc} format={(v) => v.toLocaleString('en-US')} />}>
          <Stats
            items={[
              { label: 'Closing price', value: res.price.toFixed(2) },
              { label: 'Shares executed', value: res.volume.toLocaleString('en-US') },
              { label: 'Leftover imbalance', value: res.imbalance.toLocaleString('en-US'), hint: res.imbalance > 0 ? 'unfilled buyers' : res.imbalance < 0 ? 'unfilled sellers' : 'balanced' },
            ]}
          />
          <Chart
            data={[line(grid, curves.demand, 'Buy interest at or above the price'), line(grid, curves.supply, 'Sell interest at or below the price')]}
            layout={{ shapes: [{ type: 'line', x0: res.price, x1: res.price, yref: 'paper', y0: 0, y1: 1, line: { dash: 'dot', color: '#5f6b7a' } }] }}
            x="Price"
            y="Shares"
          />
        </Playground>
        <TryThis
          items={[
            'Add a 40,000-share market-on-close buy. The price does not move: the extra buying is just left as an unfilled imbalance. Now go to 60,000. The close jumps a level, and that is what an index-inclusion day looks like.',
            'Add a sell imbalance instead. The exchange publishes imbalances before the uncross; algorithms read them and add liquidity on the other side.',
          ]}
        />
        <OnTheJob>
          Exchanges have hard cut-offs for auction orders (and for cancelling them). If a strategy’s closing orders are not in
          on time, the position is left untraded until tomorrow. Watching that auction orders are accepted, and that the
          auction fills match what was expected, is a daily task on the late shift.
        </OnTheJob>
      </Section>

      <Section title="4. Who trades when">
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Market</th><th className="wrap">Local hours</th><th className="wrap">Copenhagen (winter)</th><th className="wrap">Worth knowing</th></tr></thead>
            <tbody>
              <tr><td>Tokyo</td><td className="wrap">09:00–11:30, 12:30–15:30</td><td className="wrap">01:00–07:30 with a lunch break</td><td className="wrap">Tick sizes and daily price limits differ from Europe; T+2</td></tr>
              <tr><td>Europe (e.g. Nasdaq Copenhagen, Xetra, Euronext)</td><td className="wrap">09:00–17:30 CET (London 08:00–16:30)</td><td className="wrap">Same</td><td className="wrap">Opening and closing auctions on each exchange; many venues trade the same stock; volatility interruptions</td></tr>
              <tr><td>US (NYSE, Nasdaq)</td><td className="wrap">09:30–16:00 ET</td><td className="wrap">15:30–22:00</td><td className="wrap">Pre- and post-market trading; LULD halts; T+1; earnings mostly released outside hours</td></tr>
            </tbody>
          </table>
        </div>
        <p className="muted">Daylight saving changes on different dates in the US and Europe, so for a few weeks a year the US opens at 14:30 Copenhagen time. Systems that hard-code the offset break twice a year.</p>
      </Section>

      <Takeaways
        items={[
          'The order book matches by price, then time; trades print at the resting order’s price.',
          'Spread is the cost of immediacy; depth decides the cost of size.',
          'Measure costs in basis points: 1bp = 0.01%.',
          'The closing auction sets the official close and concentrates volume; missing it leaves positions untraded.',
          'Asia, Europe and the US trade at different hours under different rules; know them in Copenhagen time.',
        ]}
      />
      <InterviewCorner id="market" />
      <Quiz
        questions={[
          {
            q: 'Asks: 600 @ 10.01 (arrived first), 400 @ 10.01, 1,000 @ 10.02. A buy limit for 800 @ 10.02 arrives. It fills…',
            options: ['800 @ 10.02', '600 @ 10.01 and 200 @ 10.01', '600 @ 10.01, 200 @ 10.02', '800 @ 10.01 from the second seller'],
            answer: 1,
            why: 'Best price first (10.01), oldest first within the price: 600 from the first seller, then 200 from the second, both at 10.01. Your limit 10.02 is only the worst you will accept.',
          },
          {
            q: 'A $20 stock has a one-cent spread. In basis points that is…',
            options: ['0.5bp', '1bp', '5bp', '50bp'],
            answer: 2,
            why: '0.01 / 20 = 0.0005 = 5bp.',
          },
          {
            q: 'How does an auction choose the closing price?',
            options: ['The last continuous trade', 'The average of all orders', 'The price that executes the most shares', 'The price set by the market makers'],
            answer: 2,
            why: 'Maximum executable volume; ties broken by the smallest imbalance, then by closeness to a reference price.',
          },
        ]}
      />
      <LessonFooter id="market" />
    </article>
  );
}
