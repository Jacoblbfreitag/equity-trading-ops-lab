import { useMemo, useState } from 'react';
import { Chart, line } from '../components/Chart';
import { TexBlock } from '../components/Formula';
import { Playground, Slider, Stats, Toggle, pct } from '../components/Controls';
import { CodeRef, Example, InPlainWords, InterviewCorner, LessonFooter, LessonHeader, Note, OnTheJob, Quiz, Section, Symbols, Takeaways, Term, TryThis } from '../components/Lesson';
import { makeGaussian } from '../models/math/rng';
import { applySplit, backAdjust, dividendCash, dividendFactor, exDatePrice, mergerSpread } from '../models/corpactions';

const splits: { label: string; n: number; o: number }[] = [
  { label: '2-for-1', n: 2, o: 1 },
  { label: '3-for-2', n: 3, o: 2 },
  { label: '10-for-1', n: 10, o: 1 },
  { label: '1-for-10 (reverse)', n: 1, o: 10 },
];

function rawSeries() {
  const g = makeGaussian(5);
  let p = 300;
  const out: number[] = [];
  for (let i = 0; i < 80; i++) {
    p *= Math.exp(0.012 * g());
    out.push(i >= 50 ? p / 2 : p);
  }
  // A 6.00 dividend goes ex on day 25.
  return out.map((x, i) => (i >= 25 ? x - 6 * (i >= 50 ? 0.5 : 1) : x));
}

export default function CorpActions() {
  // ── Split ──
  const [sp, setSp] = useState(0);
  const [qty, setQty] = useState(12000);
  const [px, setPx] = useState(240);
  const s = splits[sp];
  const after = applySplit(qty, px, s.n, s.o);

  // ── Dividend ──
  const [dq, setDq] = useState(-10000);
  const [div, setDiv] = useState(1.5);
  const [prev, setPrev] = useState(60);
  const [wht, setWht] = useState(0.15);
  const exPx = exDatePrice(prev, div);
  const pricePnl = dq * (exPx - prev);
  const cash = dividendCash(dq, div, wht);

  // ── Back-adjust ──
  const [adj, setAdj] = useState<'raw' | 'adjusted'>('raw');
  const raw = useMemo(rawSeries, []);
  const adjusted = backAdjust(raw, [
    { index: 25, factor: dividendFactor(raw[24], 6) },
    { index: 50, factor: 0.5 },
  ]);
  const xs = raw.map((_, i) => i);

  // ── Merger ──
  const [cashOffer, setCashOffer] = useState(30);
  const [ratio, setRatio] = useState(0.4);
  const [acq, setAcq] = useState(50);
  const [tgt, setTgt] = useState(47);
  const [daysClose, setDaysClose] = useState(150);
  const [fallback, setFallback] = useState(36);
  const mg = mergerSpread({ cash: cashOffer, ratio, acquirerPrice: acq, targetPrice: tgt, daysToClose: daysClose, fallbackPrice: fallback });

  return (
    <article>
      <LessonHeader id="corpactions" />

      <Section title="1. Why corporate actions matter to an algorithm">
        <InPlainWords>
          A <Term name="Corporate action">corporate action</Term> is something a company does to its shares: splits them,
          pays a dividend, merges, spins off a division, changes its name. Each changes the price, the number of shares or the
          security itself overnight, for reasons that have nothing to do with supply and demand. A model that is not told sees
          a fake price move and trades on it. Getting them right (in the data, the positions, open orders and the broker’s
          books) is a core ops task, and the ad names it twice.
        </InPlainWords>
      </Section>

      <Section title="2. Splits">
        <TexBlock>{String.raw`q' = q\cdot\frac{n}{o}, \qquad p' = p\cdot\frac{o}{n}, \qquad q'p' = qp`}</TexBlock>
        <Symbols items={[['n\\text{-for-}o', 'n new shares for every o old shares (a reverse split has n < o)']]} />
        <Playground
          controls={
            <>
              <Toggle label="Split" value={String(sp)} onChange={(v) => setSp(Number(v))} options={splits.map((x, i) => ({ value: String(i), label: x.label }))} />
              <Slider label="Shares held" value={qty} min={-30000} max={30000} step={1000} onChange={setQty} format={(v) => v.toLocaleString('en-US')} />
              <Slider label="Close before the split" value={px} min={2} max={600} step={1} onChange={setPx} />
            </>
          }
        >
          <Stats
            items={[
              { label: 'Shares after', value: after.qty.toLocaleString('en-US', { maximumFractionDigits: 1 }) },
              { label: 'Price after', value: after.price.toFixed(2) },
              { label: 'Position value', value: `${after.value.toLocaleString('en-US')} (unchanged)` },
            ]}
          />
        </Playground>
        <p>
          On the effective date, check: the position at the prime broker shows the new quantity; the model’s history is
          adjusted (or it sees a −50% day); open orders were cancelled or adjusted (a limit buy at the old price is now far
          above the market); and any cash paid for fractional shares is booked. Reverse splits often come with a new{' '}
          <Term name="Identifier">ISIN</Term>.
        </p>
      </Section>

      <Section title="3. Dividends and the ex-date">
        <p>
          On the <Term name="Ex-date">ex-date</Term> the share starts trading without the dividend, so it opens about the
          dividend lower. Longs receive the dividend on the payment date (less any withholding tax); shorts must pay it to the
          lender of the shares (a <Term name="Manufactured dividend">manufactured dividend</Term>).
        </p>
        <Playground
          controls={
            <>
              <Slider label="Position (shares)" value={dq} min={-30000} max={30000} step={1000} onChange={setDq} format={(v) => v.toLocaleString('en-US')} />
              <Slider label="Dividend per share" value={div} min={0.1} max={5} step={0.05} onChange={setDiv} format={(v) => v.toFixed(2)} />
              <Slider label="Close before the ex-date" value={prev} min={10} max={200} step={1} onChange={setPrev} />
              <Slider label="Withholding tax on the long" value={wht} min={0} max={0.3} step={0.01} onChange={setWht} format={(v) => pct(v, 0)} />
            </>
          }
        >
          <Stats
            items={[
              { label: 'Theoretical ex-date open', value: exPx.toFixed(2) },
              { label: 'Price P&L from the drop', value: Math.round(pricePnl).toLocaleString('en-US') },
              { label: 'Dividend cash', value: Math.round(cash).toLocaleString('en-US'), hint: dq < 0 ? 'paid to the stock lender' : 'received, after withholding' },
              { label: 'Net', value: Math.round(pricePnl + cash).toLocaleString('en-US') },
            ]}
          />
        </Playground>
        <Example>
          Short 10,000 shares, $1.50 dividend: the price drop gains $15,000, the manufactured dividend costs $15,000, net zero.
          Long 10,000 with 15% withholding: the drop costs $15,000, the dividend pays $12,750 (part of the tax may be
          reclaimable later), net −$2,250. If the dividend is not booked, the P&amp;L report shows a fake gain or loss on the
          ex-date, and the cash reconciliation breaks on the payment date.
        </Example>
      </Section>

      <Section title="4. Back-adjusted history">
        <p>
          Models need returns, not prices. Raw closes have a drop at every dividend and split; the{' '}
          <Term name="Adjustment factor">adjustment factor</Term> scales all earlier prices so the return series is right. This
          stock pays 6.00 on day 25 and splits 2-for-1 on day 50.
        </p>
        <Toggle value={adj} onChange={setAdj} options={[{ value: 'raw', label: 'Raw closes' }, { value: 'adjusted', label: 'Back-adjusted' }]} />
        <Chart data={[line(xs, adj === 'raw' ? raw : adjusted, adj === 'raw' ? 'Raw close' : 'Back-adjusted close')]} x="Day" y="Price" />
        <TexBlock>{String.raw`f_{\text{div}} = 1 - \frac{D}{P_{\text{prev close}}}, \qquad f_{\text{split}} = \frac{o}{n}, \qquad P^{\text{adj}}_t = P_t \prod_{\text{events after } t} f`}</TexBlock>
        <TryThis items={['Compare the two charts: in the raw series the model would see a −2% day (dividend) and a −50% day (split). In the adjusted series both disappear, and the latest prices are unchanged.']} />
      </Section>

      <Section title="5. Mergers and takeovers">
        <p>
          Once a bid is announced, the target trades at a discount to the offer: the <Term name="Deal spread">deal spread</Term>,
          the price of the risk that the deal fails. <Term name="Merger arbitrage">Merger arbitrage</Term> funds earn it; a
          stat-arb model should usually stop treating the target as a normal stock.
        </p>
        <Playground
          controls={
            <>
              <Slider label="Cash per target share" value={cashOffer} min={0} max={60} step={1} onChange={setCashOffer} />
              <Slider label="Acquirer shares per target share" value={ratio} min={0} max={1.5} step={0.05} onChange={setRatio} format={(v) => v.toFixed(2)} />
              <Slider label="Acquirer price" value={acq} min={10} max={100} step={0.5} onChange={setAcq} />
              <Slider label="Target price" value={tgt} min={10} max={80} step={0.25} onChange={setTgt} />
              <Slider label="Days to expected close" value={daysClose} min={20} max={400} step={10} onChange={setDaysClose} />
              <Slider label="Target price if the deal fails" value={fallback} min={10} max={60} step={0.5} onChange={setFallback} />
            </>
          }
        >
          <Stats
            items={[
              { label: 'Offer value', value: mg.offer.toFixed(2) },
              { label: 'Spread', value: `${mg.spread.toFixed(2)} (${pct(mg.spreadPct, 1)})` },
              { label: 'Annualised', value: pct(mg.annualised, 1) },
              { label: 'Implied completion probability', value: mg.impliedProb >= 0 && mg.impliedProb <= 1 ? pct(mg.impliedProb, 0) : 'n/m' },
            ]}
          />
        </Playground>
        <TexBlock>{String.raw`P_{\text{target}} = \pi \cdot \text{Offer} + (1-\pi)\cdot P_{\text{fail}} \;\Rightarrow\; \pi = \frac{P_{\text{target}} - P_{\text{fail}}}{\text{Offer} - P_{\text{fail}}}`}</TexBlock>
        <Note title="Stock deals move with the acquirer">
          With a share component, the offer value moves with the acquirer’s price, so the target now trades like the acquirer.
          Move the acquirer price and watch the offer value. Arbitrageurs hedge by shorting {ratio.toFixed(2)} acquirer shares per
          target share.
        </Note>
      </Section>

      <Section title="6. Symbols, spin-offs and halts">
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Event</th><th className="wrap">What can break</th><th className="wrap">What ops does</th></tr></thead>
            <tbody>
              <tr><td><Term name="Symbol change">Symbol change</Term></td><td className="wrap">Orders on the old ticker are rejected; the stock vanishes from the model; a reused ticker maps to the wrong company</td><td className="wrap">Update mappings keyed on stable identifiers (ISIN, FIGI) before the open; check positions roll over</td></tr>
              <tr><td><Term name="Spin-off">Spin-off</Term></td><td className="wrap">A new stock appears in the account that no strategy holds; the parent drops by the value spun off</td><td className="wrap">Treat the new shares as an unintended position; adjust parent history; decide with the team whether to sell</td></tr>
              <tr><td>Rights issue</td><td className="wrap">Rights appear and have value; the share price adjusts; election deadlines</td><td className="wrap">Book the rights, adjust history (TERP factor), make the election on time</td></tr>
              <tr><td>Tender offer / squeeze-out</td><td className="wrap">Shares are bought out; the stock delists</td><td className="wrap">Remove from the universe; make sure positions are tendered or settled; cover shorts in time</td></tr>
              <tr><td><Term name="Trading halt">Trading halt</Term></td><td className="wrap">Orders rejected or stuck; price stale; reopening auction gaps</td><td className="wrap">Pause the name; check why (news pending, volatility limit, regulatory); watch the reopening</td></tr>
            </tbody>
          </table>
        </div>
        <OnTheJob>
          A good morning routine: read the corporate-action feed for today and the next few days, match it against positions
          and the universe, and confirm with the prime broker’s notices. Most corporate-action losses come from events that
          were announced weeks in advance and simply missed.
        </OnTheJob>
        <CodeRef file="src/models/corpactions.ts">applySplit(), dividendCash(), backAdjust() and mergerSpread().</CodeRef>
      </Section>

      <Takeaways
        items={[
          'Splits change quantity and price, not value; adjust positions, history and open orders.',
          'On the ex-date the price drops by about the dividend; longs receive it, shorts pay it.',
          'Back-adjust history with multiplicative factors so returns are right.',
          'A takeover target trades at a spread to the offer; the spread implies a completion probability.',
          'Symbol changes, spin-offs, rights and halts each need mappings, bookings and decisions on the day.',
        ]}
      />
      <InterviewCorner id="corpactions" />
      <Quiz
        questions={[
          {
            q: 'You hold 3,000 shares at 90 before a 3-for-2 split. After it you hold…',
            options: ['2,000 shares at 135', '4,500 shares at 60', '9,000 shares at 30', '4,500 shares at 90'],
            answer: 1,
            why: '3,000 × 3/2 = 4,500 shares; 90 × 2/3 = 60. Value unchanged at 270,000.',
          },
          {
            q: 'Short 5,000 shares through a $2 ex-date. Ignoring other moves, total P&L is…',
            options: ['+$10,000', '−$10,000', '0', '+$20,000'],
            answer: 2,
            why: 'The price drop gains $10,000; the manufactured dividend costs $10,000.',
          },
          {
            q: 'Offer $40 cash, target at $38, undisturbed price $30. Implied probability of completion?',
            options: ['95%', '80%', '75%', '50%'],
            answer: 1,
            why: '(38 − 30) / (40 − 30) = 80%.',
          },
        ]}
      />
      <LessonFooter id="corpactions" />
    </article>
  );
}
