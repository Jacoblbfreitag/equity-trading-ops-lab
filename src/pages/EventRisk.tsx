import { useState } from 'react';
import { Playground, Slider } from '../components/Controls';
import { Example, InPlainWords, InterviewCorner, LessonFooter, LessonHeader, Note, OnTheJob, Quiz, Section, Takeaways, Term, TryThis } from '../components/Lesson';
import { stockByTicker } from '../data/universe';
import { daysToLiquidate } from '../models/risk';

interface Row {
  ticker: string;
  qty: number;
  earningsIn: number | null;
  event: string;
  eventScore: number;
  shortInterest: number;
  impliedMove: number;
}

/** A fictional screen for tomorrow. eventScore: 0 none, 1 watch, 2 material, 3 binary. */
const rows: Row[] = [
  { ticker: 'SILX', qty: 60_000, earningsIn: 1, event: 'Results after the US close tomorrow', eventScore: 2, shortInterest: 0.03, impliedMove: 0.09 },
  { ticker: 'CLDW', qty: -110_000, earningsIn: 12, event: 'Takeover rumour in press; company “does not comment”', eventScore: 2, shortInterest: 0.18, impliedMove: 0.06 },
  { ticker: 'MDTC', qty: 70_000, earningsIn: 30, event: 'FDA advisory committee vote on lead device in 2 days', eventScore: 3, shortInterest: 0.05, impliedMove: 0.14 },
  { ticker: 'PHRX', qty: -60_000, earningsIn: 25, event: 'None known', eventScore: 0, shortInterest: 0.01, impliedMove: 0.03 },
  { ticker: 'GRNB', qty: 150_000, earningsIn: 40, event: 'Stress-test results next week', eventScore: 1, shortInterest: 0.02, impliedMove: 0.035 },
  { ticker: 'NRDB', qty: -520_000, earningsIn: 18, event: 'Added to a major index at Friday’s close', eventScore: 2, shortInterest: 0.02, impliedMove: 0.025 },
  { ticker: 'PETR', qty: -40_000, earningsIn: 8, event: 'OPEC+ meeting at the weekend', eventScore: 1, shortInterest: 0.04, impliedMove: 0.04 },
  { ticker: 'VOLT', qty: 180_000, earningsIn: null, event: 'Shares halted: “pending announcement”', eventScore: 3, shortInterest: 0.12, impliedMove: 0.2 },
  { ticker: 'KRNE', qty: -90_000, earningsIn: 3, event: 'Lock-up expiry of a large holder', eventScore: 1, shortInterest: 0.09, impliedMove: 0.05 },
];

const toUsd: Record<string, number> = { USD: 1, EUR: 1.16, DKK: 0.155, SEK: 0.105, JPY: 0.0067 };

export default function EventRisk() {
  const [earnDays, setEarnDays] = useState(3);
  const [siLimit, setSiLimit] = useState(0.1);
  const [adWarn, setAdWarn] = useState(0.5);
  const [selected, setSelected] = useState('MDTC');

  const scored = rows
    .map((r) => {
      const s = stockByTicker(r.ticker);
      const mv = r.qty * s.price * toUsd[s.ccy];
      const dtl = daysToLiquidate(r.qty, s.adv, 0.1);
      const flags: string[] = [];
      let score = r.eventScore;
      if (r.earningsIn !== null && r.earningsIn <= earnDays) { flags.push(`earnings in ${r.earningsIn}d`); score += 2; }
      if (r.qty < 0 && r.shortInterest >= siLimit) { flags.push(`short, ${(r.shortInterest * 100).toFixed(0)}% short interest`); score += 1; }
      if (dtl >= adWarn) { flags.push(`${dtl.toFixed(1)} days to exit`); score += 1; }
      const atRisk = Math.abs(mv) * r.impliedMove;
      const action = score >= 4 ? 'Exclude / flatten' : score >= 2 ? 'Reduce or cap' : score >= 1 ? 'Watch' : 'No action';
      return { ...r, mv, dtl, flags, score, atRisk, action, name: s.name, sector: s.sector };
    })
    .sort((a, b) => b.score - a.score || b.atRisk - a.atRisk);
  const sel = scored.find((r) => r.ticker === selected) ?? scored[0];

  const note = `RISK FLAG — ${sel.ticker} (${sel.name}, ${sel.sector})
Position: ${sel.qty > 0 ? 'long' : 'short'} ${Math.abs(sel.qty).toLocaleString('en-US')} sh ≈ $${(Math.abs(sel.mv) / 1e6).toFixed(1)}m; ${sel.dtl.toFixed(2)} days to exit at 10% ADV
Event: ${sel.event}${sel.flags.length ? `; ${sel.flags.join('; ')}` : ''}
Size of risk: options imply ±${(sel.impliedMove * 100).toFixed(1)}% → ±$${Math.round(sel.atRisk / 1000).toLocaleString('en-US')}k
Why the model can't see it: ${sel.eventScore >= 2 ? 'price will be driven by the event outcome, not by peers or history' : 'normal behaviour likely; monitor'}
Suggested action: ${sel.action}`;

  return (
    <article>
      <LessonHeader id="eventrisk" />

      <Section title="1. What the model cannot see">
        <InPlainWords>
          A statistical model learns how stocks normally behave. Some days a stock will not behave normally, and you can often
          know in advance: results are due, a drug-approval panel votes tomorrow, a takeover rumour is circulating, an{' '}
          <Term name="Index rebalance">index rebalance</Term> forces billions to trade at the close, or a heavily shorted stock
          could <Term name="Short squeeze">squeeze</Term>. “Equity risk analysis” in the ad means finding these stocks before
          the models trade them, judging how big the risk is, and recommending what to do.
        </InPlainWords>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Event type</th><th className="wrap">Why it breaks stat arb</th><th className="wrap">Where to look</th></tr></thead>
            <tbody>
              <tr><td>Earnings, trading updates</td><td className="wrap">Large stock-specific jump; peers do not follow</td><td className="wrap">Company calendars, Bloomberg EVTS / Eikon events</td></tr>
              <tr><td>M&amp;A (deal or rumour)</td><td className="wrap">Target pinned to the offer; acquirer may fall; peers re-rate</td><td className="wrap">News, exchange announcements, unusual options volume</td></tr>
              <tr><td>Regulatory decisions</td><td className="wrap">Binary outcome: approvals, antitrust rulings, fines, licences</td><td className="wrap">FDA/EMA calendars, competition authorities, court dates</td></tr>
              <tr><td>Index changes</td><td className="wrap">Forced buying or selling at the close, unrelated to value</td><td className="wrap">Index provider announcements (effective dates)</td></tr>
              <tr><td>Capital markets</td><td className="wrap">Placements, rights issues, lock-up expiries push the price down</td><td className="wrap">Prospectuses, IPO calendars, exchange notices</td></tr>
              <tr><td>Short squeeze</td><td className="wrap">Shorts rush to cover; moves of 50%+ possible</td><td className="wrap"><Term name="Short interest">Short interest</Term>, borrow cost, recalls from the prime broker</td></tr>
              <tr><td>Halts, sanctions, delisting</td><td className="wrap">Cannot trade; price gaps on reopening</td><td className="wrap">Exchange notices, sanctions lists</td></tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="2. Screen the book">
        <p>
          The same nine positions as in Module 6, with tomorrow’s known events (fictional). Each row scores the event itself
          plus earnings proximity, crowded shorts and liquidity. Click a row to draft the note you would send.
        </p>
        <Playground
          controls={
            <>
              <Slider label="Flag earnings within (days)" value={earnDays} min={0} max={10} step={1} onChange={setEarnDays} />
              <Slider label="Flag shorts with short interest ≥" value={siLimit} min={0.02} max={0.3} step={0.01} onChange={setSiLimit} format={(v) => `${(v * 100).toFixed(0)}%`} />
              <Slider label="Flag days to exit ≥" value={adWarn} min={0.1} max={2} step={0.1} onChange={setAdWarn} format={(v) => v.toFixed(1)} />
            </>
          }
        >
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Stock</th><th>Position</th><th className="wrap">Event</th><th>Implied move</th><th>$ at risk</th><th>Score</th><th>Action</th></tr></thead>
              <tbody>
                {scored.map((r) => (
                  <tr key={r.ticker} onClick={() => setSelected(r.ticker)} style={{ cursor: 'pointer', background: r.ticker === sel.ticker ? 'var(--accent-soft)' : undefined }}>
                    <td><strong>{r.ticker}</strong></td>
                    <td>{(r.mv / 1e6).toFixed(1)}m</td>
                    <td className="wrap">{r.event}{r.flags.length > 0 && <div className="muted">{r.flags.join(' · ')}</div>}</td>
                    <td>±{(r.impliedMove * 100).toFixed(1)}%</td>
                    <td>${Math.round(r.atRisk / 1000).toLocaleString('en-US')}k</td>
                    <td>{r.score}</td>
                    <td className={r.score >= 2 ? 'neg' : ''}>{r.action}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <pre className="note-out">{note}</pre>
        </Playground>
        <TryThis
          items={[
            'VOLT is halted “pending announcement” and the book is long $2.6m. What could the announcement be, and why does it not matter much which one it is for the model? (It will gap on reopening, and the model cannot trade until then.)',
            'NRDB is joining an index. The book is short. Index funds must buy at Friday’s close: what does that do to a short position into the close?',
            'Lower the short-interest threshold to 5%. Which shorts become crowded? Short-squeeze risk is asymmetric: the loss on a short has no cap.',
          ]}
        />
        <Example title="Implied move">
          Options prices tell you how big a move the market expects. Before results, the straddle (call + put at the money)
          for the nearest expiry, divided by the share price, is roughly the expected size of the move. A ±9% implied move on a
          $8.9m position is about $800k of event risk on one name, more than many days of P&amp;L for the whole book.
        </Example>
      </Section>

      <Section title="3. Do nothing, reduce, or exclude?">
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Decision</th><th className="wrap">When</th><th className="wrap">Cost</th></tr></thead>
            <tbody>
              <tr><td>Do nothing</td><td className="wrap">Event is small relative to the position, or the strategy is designed to trade it (e.g. an earnings strategy)</td><td className="wrap">Event risk stays in the book</td></tr>
              <tr><td>Reduce / cap</td><td className="wrap">Material but not binary; diversify the risk away</td><td className="wrap">Trading costs; lost expected alpha</td></tr>
              <tr><td>Exclude / flatten</td><td className="wrap">Binary or unmodellable (deal pending, approval vote, halt); <Term name="Restricted list">restricted</Term> names</td><td className="wrap">Trading costs; may miss a favourable outcome</td></tr>
            </tbody>
          </table>
        </div>
        <Note title="Sector context">
          Each sector has its own calendar. Banks: central bank meetings, stress tests, capital rules. Pharma and medtech: trial
          read-outs, FDA and EMA decisions, patent rulings. Energy: OPEC+ meetings, oil inventories. Tech: product launches,
          export controls. Utilities and renewables: auctions, subsidy and tariff decisions. Knowing which applies is the
          “sector and stock analysis” in the ad.
        </Note>
        <OnTheJob>
          The decision is the trading or research team’s, under agreed rules. Your job is to make sure they know in time, with
          the facts in four lines like the note above. Be specific about timing (“vote 16:00 ET Thursday”) and size (“±$1m”).
        </OnTheJob>
      </Section>

      <Takeaways
        items={[
          'Statistical models cannot see scheduled or rumoured events; ops screens for them.',
          'Earnings, M&A, regulatory decisions, index changes, capital raises, squeezes and halts are the main types.',
          'Size the risk: position × implied move, plus liquidity and crowding.',
          'Recommend: do nothing, reduce, or exclude, and say why.',
          'Send short, specific notes: what, when, how big, what to do.',
        ]}
      />
      <InterviewCorner id="eventrisk" />
      <Quiz
        questions={[
          {
            q: 'A stock in your short book is added to a major index at Friday’s close. Index funds must…',
            options: ['Sell it at the close', 'Buy it at the close', 'Ignore it', 'Buy it on Monday'],
            answer: 1,
            why: 'Index funds must own the new member on the effective date, so they buy at the close. Bad for a short position into that auction.',
          },
          {
            q: 'Long $5m, options imply a ±12% move on results. Rough event risk?',
            options: ['$60k', '$600k', '$6m', '$1.2m'],
            answer: 1,
            why: '5,000,000 × 0.12 = $600,000.',
          },
          {
            q: 'Which event is closest to binary?',
            options: ['A quarterly results release', 'An FDA approval vote on a company’s only drug', 'An OPEC+ meeting', 'A lock-up expiry'],
            answer: 1,
            why: 'Approval or rejection of a single-product company’s drug can move the stock ±50%; the outcome is close to yes/no.',
          },
        ]}
      />
      <LessonFooter id="eventrisk" />
    </article>
  );
}
