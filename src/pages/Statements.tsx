import { useState } from 'react';
import { Chart, line } from '../components/Chart';
import { TexBlock } from '../components/Formula';
import { Playground, Slider, Stats, Toggle, pct } from '../components/Controls';
import { CodeRef, Example, InPlainWords, InterviewCorner, LessonFooter, LessonHeader, Note, OnTheJob, Quiz, Section, Symbols, Takeaways, Term, TryThis } from '../components/Lesson';
import { incomeStatement, peRatio, reactionPath, sue, surprisePct } from '../models/statements';

const m = (x: number) => `${x < 0 ? '−' : ''}${Math.abs(x).toLocaleString('en-US', { maximumFractionDigits: 0 })}m`;

const headlines: { text: string; score: number; issue: string }[] = [
  { text: 'Pharmex raises full-year sales guidance after strong quarter', score: 0.82, issue: 'Clear and new. A guidance raise is one of the strongest positive news types.' },
  { text: 'Nordbank denies report it is in talks to buy rival', score: -0.1, issue: 'A model that keys on “buy rival” may score this as M&A news. The denial is the news.' },
  { text: 'REPEAT: Pharmex raises full-year sales guidance', score: 0.8, issue: 'A duplicate. Count it twice and the signal doubles for no reason. Deduplication is a data check.' },
  { text: 'Havn Shipping CEO to step down; shares halted pending announcement', score: -0.35, issue: 'Ambiguous direction and a halt: the strategy cannot trade it anyway, and the reopening may gap.' },
  { text: 'Voltaris wins 1.2GW offshore contract (published 14:32 UTC)', score: 0.65, issue: 'If the system read 14:32 as Copenhagen time, the model would think it knew this an hour before it did: look-ahead.' },
  { text: 'Kroner beats on EPS, misses on revenue, cuts margin outlook', score: -0.4, issue: 'Mixed. The outlook usually dominates. Simple word counts get this wrong.' },
];

export default function Statements() {
  // ── Income statement ──
  const [revenue, setRevenue] = useState(10000);
  const [gm, setGm] = useState(0.55);
  const [opex, setOpex] = useState(0.3);
  const [interest, setInterest] = useState(200);
  const [tax, setTax] = useState(0.22);
  const [price, setPrice] = useState(120);
  const shares = 230; // million shares; money is in millions, so EPS = net income (m) / shares (m)
  const is = incomeStatement({ revenue, grossMargin: gm, opexPctRevenue: opex, interest, taxRate: tax, shares });

  // ── Surprise ──
  const [actual, setActual] = useState(1.12);
  const [consensus, setConsensus] = useState(1.0);
  const [disp, setDisp] = useState(0.05);
  const [drift, setDrift] = useState(0.12);
  const [seed, setSeed] = useState(4);
  const s = sue(actual, consensus, disp);
  const sueCapped = Math.max(-4, Math.min(4, s));
  const path = reactionPath({ sue: sueCapped, jumpPerSue: 1.5, driftPerSue: drift, noise: 0.6, days: 40, seed });
  const flat = reactionPath({ sue: sueCapped, jumpPerSue: 1.5, driftPerSue: 0, noise: 0, days: 40, seed });

  const [hl, setHl] = useState(0);

  return (
    <article>
      <LessonHeader id="statements" />

      <Section title="1. From revenue to EPS">
        <InPlainWords>
          A company sells things (revenue), pays to make them (cost of goods), pays to run itself (operating costs), pays
          interest on its debt and tax on what is left. What remains is net income; divided by the number of shares it is{' '}
          <Term name="EPS">earnings per share</Term>. The market prices the stock as a multiple of that, the{' '}
          <Term name="P/E ratio">P/E ratio</Term>. You do not need to value companies in this job, but you must be able to read
          a results release fast enough to see why a stock just moved 9%.
        </InPlainWords>
        <Playground
          controls={
            <>
              <Slider label="Revenue (m)" value={revenue} min={2000} max={20000} step={250} onChange={setRevenue} format={(v) => v.toLocaleString('en-US')} />
              <Slider label="Gross margin" value={gm} min={0.2} max={0.85} step={0.01} onChange={setGm} format={(v) => pct(v, 0)} />
              <Slider label="Operating costs, % of revenue" value={opex} min={0.05} max={0.6} step={0.01} onChange={setOpex} format={(v) => pct(v, 0)} />
              <Slider label="Interest (m)" value={interest} min={0} max={1500} step={25} onChange={setInterest} format={(v) => v.toLocaleString('en-US')} />
              <Slider label="Tax rate" value={tax} min={0} max={0.35} step={0.01} onChange={setTax} format={(v) => pct(v, 0)} />
              <Slider label="Share price" value={price} min={20} max={400} step={1} onChange={setPrice} />
            </>
          }
        >
          <div className="table-wrap">
            <table className="data">
              <tbody>
                <tr><td>Revenue</td><td>{m(revenue)}</td></tr>
                <tr><td>Gross profit</td><td>{m(is.grossProfit)}</td></tr>
                <tr><td>− Operating costs</td><td>{m(is.opex)}</td></tr>
                <tr><td><Term name="EBIT">EBIT</Term> (margin {pct(is.ebitMargin, 1)})</td><td>{m(is.ebit)}</td></tr>
                <tr><td>− Interest − tax</td><td>{m(interest + is.tax)}</td></tr>
                <tr><td><strong>Net income</strong> (margin {pct(is.netMargin, 1)})</td><td><strong>{m(is.netIncome)}</strong></td></tr>
              </tbody>
            </table>
          </div>
          <Stats
            items={[
              { label: 'EPS', value: is.eps.toFixed(2), hint: `${shares}m shares` },
              { label: 'P/E', value: Number.isFinite(peRatio(price, is.eps)) ? peRatio(price, is.eps).toFixed(1) : 'n/m', hint: 'not meaningful for a loss' },
              { label: 'Earnings yield', value: pct(is.eps / price, 1) },
            ]}
          />
        </Playground>
        <Note title="The other two statements">
          The <strong>balance sheet</strong> is a snapshot of what the company owns and owes; the <strong>cash flow
          statement</strong> starts from net income, adds back non-cash items like depreciation, adjusts for working capital,
          and shows investment and financing flows. Profits that never turn into cash are a classic warning sign. For an ops
          analyst, the balance sheet matters mostly for event risk: a company with a lot of debt due soon may need a rights
          issue, which is a corporate action and a likely price shock.
        </Note>
      </Section>

      <Section title="2. Earnings surprises and the reaction">
        <p>
          Markets price expectations. What moves a stock on results day is the gap between the number and{' '}
          <Term name="Consensus">consensus</Term>, scaled by how sure analysts were: the standardised{' '}
          <Term name="Earnings surprise">earnings surprise</Term>.
        </p>
        <TexBlock>{String.raw`\text{SUE} = \frac{\text{EPS}_{\text{actual}} - \text{EPS}_{\text{consensus}}}{\sigma_{\text{analysts}}}`}</TexBlock>
        <Symbols items={[[String.raw`\sigma_{\text{analysts}}`, 'dispersion (standard deviation) of analysts’ EPS forecasts']]} />
        <Playground
          controls={
            <>
              <Slider label="Reported EPS" value={actual} min={0.7} max={1.3} step={0.01} onChange={setActual} />
              <Slider label="Consensus EPS" value={consensus} min={0.7} max={1.3} step={0.01} onChange={setConsensus} />
              <Slider label="Analyst dispersion" value={disp} min={0.01} max={0.2} step={0.01} onChange={setDisp} />
              <Slider label="Drift after the day (per SUE, % per day)" value={drift} min={0} max={0.3} step={0.01} onChange={setDrift} />
              <Slider label="Random seed" value={seed} min={1} max={30} step={1} onChange={setSeed} />
            </>
          }
        >
          <Stats
            items={[
              { label: 'Surprise', value: pct(surprisePct(actual, consensus), 1) },
              { label: 'SUE', value: s.toFixed(1), hint: Math.abs(s) > 4 ? 'capped at ±4 in the simulation' : undefined },
              { label: 'Day-0 jump (model)', value: `${(1.5 * sueCapped).toFixed(1)}%` },
            ]}
          />
          <Chart data={[line(path.days, path.car, 'Abnormal return, simulated'), line(flat.days, flat.car, 'Jump only, no drift', { line: { dash: 'dot' } })]} x="Trading days from the announcement" y="Cumulative abnormal return (%)" />
        </Playground>
        <Example>
          EPS 1.12 against consensus 1.00 is a 12% beat. If analysts agreed closely (dispersion 0.05), that is SUE = 2.4: a
          real surprise. With dispersion 0.20 the same beat is SUE = 0.6, close to noise. The slow continuation after day 0
          is <Term name="PEAD">post-earnings-announcement drift</Term>, one of the oldest documented anomalies and a building
          block of many systematic strategies.
        </Example>
        <TryThis
          items={[
            'Keep the 12% beat but raise dispersion to 0.20. How does the reaction change?',
            'Set drift to zero. The stock jumps and then wanders: the market priced everything on day 0.',
            'A stock beats on EPS but cuts its guidance. Which number would you expect to dominate? (Hint: see the interview corner.)',
          ]}
        />
      </Section>

      <Section title="3. How a model reads the news">
        <p>
          News-driven strategies score each headline for which stocks it concerns and how positive or negative it is (a{' '}
          <Term name="Sentiment score">sentiment score</Term>), then turn recent scores into a <Term name="Signal">signal</Term>.
          The ops job is to make sure what goes in is right. Click through these headlines: each shows a model score and the
          data issue a person should catch.
        </p>
        <Toggle label="Headline" value={String(hl)} onChange={(v) => setHl(Number(v))} options={headlines.map((_, i) => ({ value: String(i), label: `#${i + 1}` }))} />
        <pre className="note-out" style={{ marginTop: 12 }}>{headlines[hl].text}</pre>
        <Stats items={[{ label: 'Model sentiment', value: headlines[hl].score.toFixed(2), hint: '−1 very negative … +1 very positive' }]} />
        <ul className="check-list"><li className={hl === 0 ? 'ok' : 'bad'}>{hl === 0 ? '✓ ' : '⚠ '}{headlines[hl].issue}</li></ul>
        <OnTheJob>
          The job ad asks you to “validate and prepare market/news data inputs”. In practice: check the feed is live and
          complete, timestamps are in the right time zone, stories map to the right company (ticker and identifier), duplicates
          are removed, and nothing arrives after the model’s cut-off. Module 4 turns these into code.
        </OnTheJob>
        <CodeRef file="src/models/statements.ts">incomeStatement(), sue() and reactionPath().</CodeRef>
      </Section>

      <Takeaways
        items={[
          'Revenue → gross profit → EBIT → net income → EPS; P/E = price ÷ EPS.',
          'Stocks react to the surprise relative to consensus, scaled by how certain analysts were (SUE).',
          'Guidance often matters more than the quarter just reported.',
          'Prices tend to drift in the direction of the surprise (PEAD).',
          'News models depend on correct entity mapping, timestamps and deduplication: that is ops work.',
        ]}
      />
      <InterviewCorner id="statements" />
      <Quiz
        questions={[
          {
            q: 'Net income 2,300m, 230m shares, share price 120. The P/E is…',
            options: ['1.2', '12', '120', '19'],
            answer: 1,
            why: 'EPS = 2,300m / 230m = 10 per share; P/E = 120 / 10 = 12. Always check the units: millions over millions.',
          },
          {
            q: 'Consensus 2.00, actual 2.10, dispersion 0.02. SUE is…',
            options: ['0.05', '5', '0.5', '10'],
            answer: 1,
            why: '(2.10 − 2.00) / 0.02 = 5: a very large surprise.',
          },
          {
            q: 'A headline timestamped 14:32 UTC is stored as 14:32 Copenhagen time. In winter the model thinks it knew the news…',
            options: ['an hour too late', 'an hour too early', 'at the right time', 'a day too early'],
            answer: 1,
            why: '14:32 UTC is 15:32 in Copenhagen in winter. Storing it as 14:32 local puts it an hour before it was published: look-ahead bias.',
          },
        ]}
      />
      <LessonFooter id="statements" />
    </article>
  );
}
