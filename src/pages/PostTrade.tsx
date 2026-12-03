import { useState } from 'react';
import { Playground, Slider, Stats, Toggle } from '../components/Controls';
import { CodeRef, Example, InPlainWords, InterviewCorner, LessonFooter, LessonHeader, Note, OnTheJob, Quiz, Section, Takeaways, Term, TryThis } from '../components/Lesson';
import { positionsFrom, reconcile, settlementDate, settlementLag, type Exec } from '../models/posttrade';

const ours: Exec[] = [
  { id: 'E1001', ticker: 'SILX', side: 'B', qty: 12000, price: 148.31 },
  { id: 'E1002', ticker: 'CLDW', side: 'S', qty: 25000, price: 62.1 },
  { id: 'E1003', ticker: 'MDTC', side: 'B', qty: 8000, price: 104.77 },
  { id: 'E1004', ticker: 'GRNB', side: 'B', qty: 30000, price: 47.62 },
  { id: 'E1005', ticker: 'PETR', side: 'S', qty: 15000, price: 88.95 },
  { id: 'E1006', ticker: 'SILX', side: 'S', qty: 4000, price: 149.02 },
  { id: 'E1007', ticker: 'MDTC', side: 'B', qty: 5000, price: 104.9 },
];

const faults: { id: string; label: string; apply: (b: Exec[]) => Exec[] }[] = [
  { id: 'late', label: 'Late fill: broker has E1008, we do not', apply: (b) => [...b, { id: 'E1008', ticker: 'GRNB', side: 'B', qty: 6000, price: 47.7 }] },
  { id: 'qty', label: 'Partial: broker shows 20,000 on E1002', apply: (b) => b.map((e) => (e.id === 'E1002' ? { ...e, qty: 20000 } : e)) },
  { id: 'px', label: 'Price: broker 104.97 on E1007', apply: (b) => b.map((e) => (e.id === 'E1007' ? { ...e, price: 104.97 } : e)) },
  { id: 'side', label: 'Side: broker has E1005 as a buy', apply: (b) => b.map((e) => (e.id === 'E1005' ? { ...e, side: 'B' } : e)) },
  { id: 'miss', label: 'Broker never got E1006', apply: (b) => b.filter((e) => e.id !== 'E1006') },
];

const start: Record<string, number> = { SILX: 50000, CLDW: -80000, MDTC: 40000, GRNB: 100000, PETR: -20000 };

export default function PostTrade() {
  const [on, setOn] = useState<Set<string>>(new Set(['late', 'qty', 'px']));
  const toggle = (id: string) => setOn((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const theirs = faults.filter((f) => on.has(f.id)).reduce((b, f) => f.apply(b), ours.map((e) => ({ ...e })));
  const rows = reconcile(ours, theirs, 0.005).sort((a, b) => b.impact - a.impact);
  const breaks = rows.filter((r) => r.status !== 'matched');
  const ourPos = positionsFrom(start, ours);
  const pbPos = positionsFrom(start, theirs);

  const [tradeDate, setTradeDate] = useState('2026-12-03');
  const [market, setMarket] = useState<'US' | 'EU' | 'UK' | 'JP'>('EU');
  const [failDays, setFailDays] = useState(3);
  const [failValue, setFailValue] = useState(2);
  // CSDR cash penalty for a failing equity delivery: 1bp of the value per business day (liquid shares).
  const penalty = failValue * 1e6 * 1e-4 * failDays;

  return (
    <article>
      <LessonHeader id="posttrade" />

      <Section title="1. Two records of every trade">
        <InPlainWords>
          Every trade exists in at least three places: our order management system, the executing broker’s books and, after
          give-up, the prime broker’s. They should agree exactly. <Term name="Reconciliation">Reconciliation</Term> means
          comparing them line by line and explaining every difference, a <Term name="Trade break">trade break</Term>, before it
          turns into a wrong position, a wrong P&amp;L or a failed settlement. It is not glamorous, and it is where an operations
          analyst’s reliability is most visible.
        </InPlainWords>
      </Section>

      <Section title="2. Reconcile the day">
        <p>Our seven executions against the broker’s end-of-day file. Switch on breaks and classify them.</p>
        <div className="toggle" role="group" style={{ flexWrap: 'wrap', marginBottom: 12 }}>
          {faults.map((f) => <button key={f.id} type="button" className={on.has(f.id) ? 'active' : ''} onClick={() => toggle(f.id)}>{f.label}</button>)}
        </div>
        <Stats
          items={[
            { label: 'Lines', value: String(rows.length) },
            { label: 'Breaks', value: String(breaks.length) },
            { label: 'Value at stake', value: `$${Math.round(breaks.reduce((s, r) => s + r.impact, 0)).toLocaleString('en-US')}` },
          ]}
        />
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Exec id</th><th>Ours</th><th>Broker</th><th>Status</th><th>Value at stake</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id}>
                  <td>{r.id}</td>
                  <td>{r.ours ? `${r.ours.side} ${r.ours.qty.toLocaleString('en-US')} ${r.ours.ticker} @ ${r.ours.price.toFixed(2)}` : '—'}</td>
                  <td>{r.theirs ? `${r.theirs.side} ${r.theirs.qty.toLocaleString('en-US')} ${r.theirs.ticker} @ ${r.theirs.price.toFixed(2)}` : '—'}</td>
                  <td className={r.status === 'matched' ? 'pos' : 'neg'}>{r.status}</td>
                  <td>{r.impact > 0 ? `$${Math.round(r.impact).toLocaleString('en-US')}` : ''}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h3>Positions: ours vs what the prime broker will show</h3>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Ticker</th><th>Start</th><th>Ours</th><th>Prime broker</th><th>Difference</th></tr></thead>
            <tbody>
              {Object.keys(ourPos).map((t) => {
                const d = ourPos[t] - (pbPos[t] ?? 0);
                return <tr key={t}><td>{t}</td><td>{start[t].toLocaleString('en-US')}</td><td>{ourPos[t].toLocaleString('en-US')}</td><td>{(pbPos[t] ?? 0).toLocaleString('en-US')}</td><td className={d === 0 ? 'pos' : 'neg'}>{d.toLocaleString('en-US')}</td></tr>;
              })}
            </tbody>
          </table>
        </div>
        <TryThis
          items={[
            'Switch on only the side break. One wrong letter creates a 30,000-share position difference: the broker thinks we are 15,000 longer, we think 15,000 shorter. Which is right decides whether the strategy is really where it thinks it is.',
            'The price break on E1007 is $350. The late fill E1008 is $286,200 of stock we do not know we own. Sort by value: which do you fix first?',
            'Turn on the missing E1006. It could be a booking on our side that never reached the broker, or a fill that was busted (cancelled) by the exchange. The fix depends on which.',
          ]}
        />
        <CodeRef file="src/models/posttrade.ts">reconcile() classifies each line; positionsFrom() rolls positions forward.</CodeRef>
      </Section>

      <Section title="3. Fix them in the right order">
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Break</th><th className="wrap">Usual cause</th><th className="wrap">Urgency</th></tr></thead>
            <tbody>
              <tr><td>Missing internally</td><td className="wrap">Fill arrived after our cut-off or the FIX message was dropped</td><td className="wrap">High: our live position is wrong and the strategy trades on it tomorrow</td></tr>
              <tr><td>Side or quantity</td><td className="wrap">Booking error, partial fill booked as full, a correction not applied</td><td className="wrap">High: position difference</td></tr>
              <tr><td>Missing at broker</td><td className="wrap">Manual booking that never reached the broker; busted trade</td><td className="wrap">High: may settle wrongly or not at all</td></tr>
              <tr><td>Security</td><td className="wrap">Wrong identifier, symbol change, wrong share class</td><td className="wrap">High: two positions wrong at once</td></tr>
              <tr><td>Price</td><td className="wrap">Rounding, average-price vs individual fills, commission included or not</td><td className="wrap">Lower: cash only, but must be fixed before settlement</td></tr>
            </tbody>
          </table>
        </div>
        <OnTheJob>
          For every break: identify, find the evidence (our FIX log, the broker’s execution report, timestamps), agree the
          right version with the broker, amend, and record the root cause. If the same cause appears twice, it needs a code
          or process fix, which is how operations makes the trading safer over time.
        </OnTheJob>
      </Section>

      <Section title="4. Settlement">
        <p>
          <Term name="Settlement">Settlement</Term> is when the shares and the cash actually move. The US moved to T+1 in May
          2024; Europe and the UK are T+2 until their planned move to T+1 on 11 October 2027; Japan is T+2. A shorter cycle
          leaves less time to fix breaks, confirm <Term name="Allocation">allocations</Term> and borrow shares for shorts.
        </p>
        <Playground
          controls={
            <>
              <label className="slider"><span className="slider-head"><span>Trade date</span><input type="date" value={tradeDate} onChange={(e) => setTradeDate(e.target.value || '2026-12-03')} /></span></label>
              <Toggle label="Market" value={market} onChange={setMarket} options={[{ value: 'US', label: 'US' }, { value: 'EU', label: 'EU' }, { value: 'UK', label: 'UK' }, { value: 'JP', label: 'Japan' }]} />
            </>
          }
        >
          <Stats items={[{ label: 'Cycle', value: `T+${settlementLag(market, tradeDate)}` }, { label: 'Settlement date', value: settlementDate(market, tradeDate) }]} />
          <p className="muted">Weekends skipped; holiday calendars left out for simplicity. Try a Friday, and a date after 2027-10-11.</p>
        </Playground>
        <h3>When settlement fails</h3>
        <Playground
          controls={
            <>
              <Slider label="Value of the failing delivery" value={failValue} min={0.5} max={20} step={0.5} onChange={setFailValue} format={(v) => `€${v}m`} />
              <Slider label="Business days late" value={failDays} min={1} max={20} step={1} onChange={setFailDays} />
            </>
          }
        >
          <Stats items={[{ label: 'CSDR penalty (liquid shares, 1bp/day)', value: `€${Math.round(penalty).toLocaleString('en-US')}` }]} />
        </Playground>
        <Note title="Fails and buy-ins">
          A <Term name="Settlement fail">settlement fail</Term> in the EU costs a daily cash penalty under CSDR (about 1bp a
          day of the value for liquid shares). If shares are still not delivered, the buyer can be bought in: a{' '}
          <Term name="Buy-in">buy-in</Term> purchases the shares elsewhere at the seller’s cost. Shorts are the usual risk: if
          the stock borrow is recalled, the fund must return the shares or fail.
        </Note>
        <Example>
          A €2m sale fails for 3 days: 2,000,000 × 0.0001 × 3 = €600 in penalties. Small on its own, but hundreds of fails
          a month add up, and repeated fails damage the relationship with the prime broker.
        </Example>
      </Section>

      <Section title="5. In pandas">
        <pre className="note-out">{`m = ours.merge(broker, on="exec_id", how="outer", suffixes=("_ours", "_brk"), indicator=True)
m["status"] = np.select(
    [m._merge == "left_only", m._merge == "right_only",
     m.ticker_ours != m.ticker_brk, m.side_ours != m.side_brk,
     m.qty_ours != m.qty_brk, (m.price_ours - m.price_brk).abs() > 0.005],
    ["missing at broker", "missing internally", "ticker", "side", "quantity", "price"],
    default="matched")
breaks = m[m.status != "matched"].sort_values("value_at_stake", ascending=False)`}</pre>
      </Section>

      <Takeaways
        items={[
          'Every trade is recorded by us, the executing broker and the prime broker; reconcile them every day.',
          'Classify breaks: missing either side, side, quantity, security, price.',
          'Fix by risk: anything that changes the live position comes first.',
          'US settles T+1, Europe T+2 until October 2027; shorter cycles leave less time for fixes.',
          'Fails cost CSDR penalties and can lead to buy-ins.',
        ]}
      />
      <InterviewCorner id="posttrade" />
      <Quiz
        questions={[
          {
            q: 'We booked a buy of 10,000; the broker shows a sell of 10,000. The position difference is…',
            options: ['0', '10,000', '20,000', '5,000'],
            answer: 2,
            why: '+10,000 vs −10,000 is a 20,000-share difference. Side breaks double the error.',
          },
          {
            q: 'A US trade on Friday 4 December 2026 settles…',
            options: ['Monday 7 December', 'Tuesday 8 December', 'Saturday 5 December', 'Friday 4 December'],
            answer: 0,
            why: 'T+1 skipping the weekend: Monday 7 December.',
          },
          {
            q: 'Which break do you fix first?',
            options: ['A 2-cent price difference on 5,000 shares', 'A 40,000-share fill the broker has and we do not', 'A typo in the broker’s account name', 'A commission rounding difference'],
            answer: 1,
            why: 'A missing fill means our live position is wrong by 40,000 shares, and the strategy will trade on that wrong position.',
          },
        ]}
      />
      <LessonFooter id="posttrade" />
    </article>
  );
}
