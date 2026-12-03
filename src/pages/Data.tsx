import { useMemo, useState } from 'react';
import { Chart, line, palette } from '../components/Chart';
import { Playground, Slider } from '../components/Controls';
import { CodeRef, Example, InPlainWords, InterviewCorner, LessonFooter, LessonHeader, Note, OnTheJob, Quiz, Section, Takeaways, Term, TryThis } from '../components/Lesson';
import { makeGaussian } from '../models/math/rng';
import { hhmm } from '../models/market';
import { lookAhead, validateSeries, type IssueKind } from '../models/validation';

const N = 60;
const faults: { id: string; label: string }[] = [
  { id: 'missing', label: 'Missing day (day 12)' },
  { id: 'stale', label: 'Feed stuck (days 20–24)' },
  { id: 'split', label: 'Unadjusted 2-for-1 split (day 35)' },
  { id: 'fat', label: 'Bad tick: 10× price (day 44)' },
  { id: 'halt', label: 'Halted, zero volume (day 50)' },
  { id: 'news', label: 'Real news: −14% on day 28' },
];

function makeSeries(on: Set<string>, knownSplit: boolean) {
  const g = makeGaussian(11);
  const closes: (number | null)[] = [];
  const volumes: (number | null)[] = [];
  let p = 182.5;
  for (let i = 0; i < N; i++) {
    p *= Math.exp(0.016 * g());
    if (on.has('news') && i === 28) p *= 0.86;
    let c: number | null = Math.round(p * 100) / 100;
    let v: number | null = Math.round(600_000 * (0.7 + 0.6 * Math.abs(g())));
    if (on.has('split') && i >= 35 && !knownSplit) c = Math.round((p / 2) * 100) / 100;
    if (on.has('missing') && i === 12) c = null;
    if (on.has('stale') && i >= 20 && i <= 24) c = closes[19];
    if (on.has('fat') && i === 44 && c !== null) c = c * 10;
    if (on.has('halt') && i === 50) v = 0;
    if (on.has('news') && i === 28) v = (v ?? 0) * 6;
    closes.push(c);
    volumes.push(v);
  }
  return { closes, volumes };
}

const kindColour: Record<IssueKind, string> = { missing: palette[3], 'non-positive': palette[3], stale: palette[1], 'split-like': palette[4], jump: palette[3], 'zero-volume': palette[5], 'look-ahead': palette[3] };

const news = [
  { id: 'Earnings release, Havn Shipping', published: 7 * 60 + 0 },
  { id: 'Broker upgrade, Pharmex', published: 7 * 60 + 25 },
  { id: 'Regulator fines Nordbank', published: 7 * 60 + 41 },
  { id: 'Voltaris contract win', published: 7 * 60 + 52 },
];

export default function Data() {
  const [on, setOn] = useState<Set<string>>(new Set(['missing', 'stale', 'split', 'news']));
  const [knownSplit, setKnownSplit] = useState(false);
  const [jumpSigma, setJumpSigma] = useState(5);
  const [staleDays, setStaleDays] = useState(3);
  const [cutoff, setCutoff] = useState(7 * 60 + 45);
  const toggle = (id: string) => setOn((s) => { const n = new Set(s); if (n.has(id)) n.delete(id); else n.add(id); return n; });
  const { closes, volumes } = useMemo(() => makeSeries(on, knownSplit), [on, knownSplit]);
  // If the split is on the calendar, the vendor has adjusted history and the check is told about it.
  const issues = validateSeries(closes, volumes, { jumpSigma, staleDays, knownActions: knownSplit ? [35] : [] });
  const late = lookAhead(news, cutoff);
  const xs = Array.from({ length: N }, (_, i) => i);
  const flagged = issues.filter((i) => closes[i.index] !== null);

  return (
    <article>
      <LessonHeader id="data" />

      <Section title="1. Garbage in, trades out">
        <InPlainWords>
          A model cannot tell a real 50% fall from a stock split the data vendor forgot to adjust. It will see a huge
          deviation and trade on it, with real money, in minutes. So before the signals run each morning, every input is
          checked: are all prices there, have they updated, are they plausible, are corporate actions applied, and was every
          news item really available before the cut-off? This is <Term name="Data validation">data validation</Term>, and in
          the job ad it is the line “validate and prepare market/news data inputs that feed equity signals”.
        </InPlainWords>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Check</th><th className="wrap">Catches</th><th className="wrap">Typical cause</th></tr></thead>
            <tbody>
              <tr><td>Completeness</td><td className="wrap">Missing prices, missing stocks, short files</td><td className="wrap">Vendor delay, exchange holiday, new listing not mapped</td></tr>
              <tr><td>Staleness</td><td className="wrap"><Term name="Stale price">Stale prices</Term>: same value day after day</td><td className="wrap">Feed stuck, stock suspended, wrong identifier mapped to a dead line</td></tr>
              <tr><td>Plausibility</td><td className="wrap">Zero or negative prices, moves of many σ</td><td className="wrap">Bad ticks, currency mix-ups (pence vs pounds), real news</td></tr>
              <tr><td>Corporate actions</td><td className="wrap">Moves that equal a split ratio or a dividend</td><td className="wrap">Adjustment not applied, or applied on the wrong date</td></tr>
              <tr><td>Identifiers</td><td className="wrap">The right price on the wrong stock</td><td className="wrap">Ticker reused or changed; <Term name="Identifier">ISIN/SEDOL</Term> mapping out of date</td></tr>
              <tr><td>Timing</td><td className="wrap"><Term name="Look-ahead bias">Look-ahead</Term>: data stamped after the cut-off</td><td className="wrap">Time-zone errors, revised data overwriting originals</td></tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section title="2. Run the checks">
        <p>Havn Shipping, 60 trading days. Switch faults on and off and see which checks fire.</p>
        <div className="toggle" role="group" style={{ flexWrap: 'wrap', marginBottom: 12 }}>
          {faults.map((f) => <button key={f.id} type="button" className={on.has(f.id) ? 'active' : ''} onClick={() => toggle(f.id)}>{f.label}</button>)}
        </div>
        <Playground
          controls={
            <>
              <Slider label="Jump threshold (robust σ)" value={jumpSigma} min={2} max={10} step={0.5} onChange={setJumpSigma} />
              <Slider label="Stale after (days unchanged)" value={staleDays} min={2} max={6} step={1} onChange={setStaleDays} />
              <label className="slider"><span className="slider-head"><span>Split on the corporate-action calendar (history adjusted)</span><input type="checkbox" checked={knownSplit} onChange={(e) => setKnownSplit(e.target.checked)} /></span></label>
            </>
          }
        >
          <Chart
            data={[
              line(xs, closes as number[], 'Close', { connectgaps: false }),
              { x: flagged.map((i) => i.index), y: flagged.map((i) => closes[i.index] as number), name: 'Flagged', type: 'scatter', mode: 'markers', marker: { size: 11, color: flagged.map((i) => kindColour[i.kind]), symbol: 'circle-open', line: { width: 2.5 } }, text: flagged.map((i) => i.detail), hovertemplate: '%{text}<extra></extra>' },
            ]}
            layout={{ hovermode: 'closest' }}
            x="Trading day"
            y="Price (DKK)"
          />
          <ul className="check-list">
            {issues.length === 0 ? <li className="ok">✓ No issues: inputs released to the signals.</li> : issues.map((i) => <li key={`${i.index}-${i.kind}`} className="bad">Day {i.index} · <strong>{i.kind}</strong> · {i.detail}</li>)}
          </ul>
        </Playground>
        <TryThis
          items={[
            'Switch on only “Real news”. The −14% move is flagged as a jump, correctly: a person checks the news, sees a profit warning, confirms the price, and flags the stock for event risk. The check should not decide; it should ask.',
            'Raise the jump threshold to 10σ and the news day slips through. Lower it to 3σ: on this stock nothing new fires, but across 5,000 stocks a 3σ rule raises dozens of false alarms every day. Tuning thresholds between missed errors and alert fatigue is a big part of the job.',
            'Tick the corporate-action box. The split is now expected and the alert disappears.',
            'Turn on the bad tick: a price 10× too high for one day. It is flagged as split-like twice, on the way up and on the way back. A real 1-for-10 reverse split would not undo itself the next day: that pattern is the clue that it is a bad tick.',
          ]}
        />
        <CodeRef file="src/models/validation.ts">validateSeries() and lookAhead().</CodeRef>
      </Section>

      <Section title="3. Was the news really known?">
        <p>
          The model’s morning run reads all news up to a cut-off. Anything stamped later must not be in today’s inputs. Move the
          cut-off and see which items would leak.
        </p>
        <Playground controls={<Slider label="Signal cut-off (CET)" value={cutoff} min={7 * 60} max={8 * 60} step={1} onChange={setCutoff} format={hhmm} />}>
          <div className="table-wrap">
            <table className="data">
              <thead><tr><th>Story</th><th>Published</th><th>Status</th></tr></thead>
              <tbody>{news.map((n) => <tr key={n.id}><td>{n.id}</td><td>{hhmm(n.published)}</td><td className={n.published > cutoff ? 'neg' : 'pos'}>{n.published > cutoff ? 'after cut-off: exclude' : 'ok'}</td></tr>)}</tbody>
            </table>
          </div>
          <p className="muted">{late.length} item(s) after the cut-off.</p>
        </Playground>
        <Example title="A one-hour bug">
          A vendor sends times in UTC; the loader assumes Copenhagen time. In winter every story looks one hour older than it
          is. Backtests on that data look brilliant, because the model “knew” the news an hour early, and live trading
          disappoints. The fix is to store everything in UTC, convert only for display, and test that no input’s timestamp is
          after the decision time. <Term name="Point-in-time data">Point-in-time data</Term> applies the same idea to revised
          numbers like earnings restatements.
        </Example>
      </Section>

      <Section title="4. The same checks in pandas">
        <pre className="note-out">{`import pandas as pd, numpy as np
# px: rows = dates, columns = tickers (closes); vol: same shape (volumes)
missing   = px.isna()
stale     = px.diff().eq(0).rolling(3).sum().ge(3)          # unchanged 3 days running
ret       = np.log(px).diff()
mad_sigma = 1.4826 * (ret - ret.median()).abs().median()    # robust σ per ticker
jumps     = ret.abs().gt(5 * mad_sigma)
ratio     = px.shift(1) / px
split_like = sum(((ratio / k - 1).abs() < 0.03) for k in [2, 3, 4, 5, 10, 1/2, 1/3, 1/10]).astype(bool)
zero_vol  = vol.eq(0)

flags = (pd.concat({"missing": missing, "stale": stale, "jump": jumps & ~split_like,
                    "split_like": split_like, "zero_volume": zero_vol}, axis=1)
           .stack(level=1).loc[lambda d: d.any(axis=1)])
# Remove known corporate actions before alerting:
flags = flags[~flags.index.isin(ca_calendar.index)]`}</pre>
        <Note title="Work on the whole universe at once">
          These are vectorised: one line covers 5,000 stocks. Loops over rows in Python are 100–1,000× slower and the
          morning window is short. Group the output by data source: twenty stale prices from one exchange is one problem.
        </Note>
        <OnTheJob>
          “Comfortable coding in Python and working with large datasets” in the ad means exactly this: you can write,
          read and improve checks like these, and investigate a flag by slicing a large DataFrame quickly.
        </OnTheJob>
      </Section>

      <Takeaways
        items={[
          'A model trades on whatever it is fed; data errors become real positions within minutes.',
          'Check completeness, staleness, plausibility, corporate actions, identifiers and timing every morning.',
          'Use robust volatility (MAD) so one outlier does not hide others.',
          'A flag is a question, not an answer: check the news, a second source and the corporate-action calendar.',
          'Store times in UTC; anything after the cut-off is look-ahead.',
        ]}
      />
      <InterviewCorner id="data" />
      <Quiz
        questions={[
          {
            q: 'A stock closes at 120.00, then 60.10 the next day on normal volume and no news. Most likely…',
            options: ['A crash', 'An unadjusted 2-for-1 split', 'A stale price', 'Look-ahead bias'],
            answer: 1,
            why: 'A ratio of almost exactly 2 with normal volume and no news is the signature of a split. Check the corporate-action calendar.',
          },
          {
            q: 'Why use the median absolute deviation instead of the standard deviation to scale jumps?',
            options: ['It is faster', 'Outliers barely affect it, so one bad tick does not hide others', 'It is always smaller', 'Regulators require it'],
            answer: 1,
            why: 'A single 10× tick blows up the standard deviation and makes every other jump look small. The MAD ignores it.',
          },
          {
            q: 'A London stock’s price arrives as 2,450 one day and 24.50 the next. Likely cause?',
            options: ['A 100-for-1 split', 'Pence vs pounds', 'A trading halt', 'A dividend'],
            answer: 1,
            why: 'UK stocks are quoted in pence (GBX). A feed switching between GBX and GBP is a classic data error. Check the currency field.',
          },
        ]}
      />
      <LessonFooter id="data" />
    </article>
  );
}
