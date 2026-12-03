import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Toggle } from '../components/Controls';
import { MentalDrill } from '../components/MentalDrill';
import { Example, InterviewCard, LessonFooter, LessonHeader, Note, OnTheJob, Section, Takeaways, TryThis } from '../components/Lesson';
import { extraTopics, interviewQuestions } from '../data/interview';
import { lessons } from '../lessons';

const topicLabel = (id: string) => extraTopics[id] ?? lessons.find((l) => l.id === id)?.title ?? id;

const adLines: [string, string, string][] = [
  ['Monitor live equity trading: strategy status, order placement, fills, cancellations, execution anomalies', 'Watch the order lifecycle and live statistics; know what a normal reject, cancel and fill rate looks like', '/execution'],
  ['Intraday P&L and risk monitoring (exposure, limits, unintended positions); escalate quickly', 'Gross, net, beta-net, sector and single-name limits; positions vs targets; escalate with numbers', '/risk'],
  ['Equity risk analysis: sector and stock analysis, M&A, regulatory changes, short-term risks', 'Screen the book for events the models cannot see; write short risk notes', '/eventrisk'],
  ['Validate and prepare market/news data inputs', 'Completeness, staleness, plausibility, corporate actions, identifiers, timestamps', '/data'],
  ['Investigate and resolve trade breaks, missing fills, booking issues, broker discrepancies', 'Reconcile executions and positions with brokers; classify and fix breaks by risk', '/posttrade'],
  ['Support post-trade workflows: reconciliations, bookings, settlement', 'Allocations, give-ups, T+1/T+2, fails and CSDR penalties', '/posttrade'],
  ['Handle corporate actions, symbol changes and trading halts', 'Splits, dividends, mergers, spin-offs; identifier mappings; halts and reopenings', '/corpactions'],
  ['Familiarity with statistical arbitrage and mean reversion', 'Spreads, z-scores, half-life, and why events break them', '/statarb'],
  ['Understanding of financial statements', 'Revenue to EPS, surprises vs consensus, guidance, news signals', '/statements'],
  ['Interest in market structure; comfortable with Python and large datasets', 'Order books, auctions, impact; vectorised pandas for checks and reconciliations', '/market'],
];

const STORAGE_KEY = 'etol-checklist-v1';
const checklistItems = [
  'Can explain what a systematic fund does and draw the pipeline from data to settlement (Module 0)',
  'Can read an order book, compute a spread in bp and explain the closing auction (Module 1)',
  'Can walk from revenue to EPS and explain an earnings surprise and PEAD (Module 2)',
  'Can explain a pairs trade, a z-score rule and a half-life, and why a takeover breaks it (Module 3)',
  'Can list six input-data checks and write the pandas for them (Module 4)',
  'Can explain VWAP, TWAP, POV, slippage vs arrival and implementation shortfall (Module 5)',
  'Can compute gross, net and beta-adjusted exposure and find an unintended position (Module 6)',
  'Can handle a split, a dividend ex-date (long and short) and a merger spread (Module 7)',
  'Can reconcile two trade files and say which break to fix first; know T+1 vs T+2 (Module 8)',
  'Can screen a book for event risk and write a four-line risk note (Module 9)',
  'Scored 10+ with no mistakes in the 90-second drill below, three days running',
  'Have done the Python warm-up below without looking anything up',
  'Have three STAR stories: an error I caught, pressure, ownership of a problem',
  'Know this week’s market themes and calendar, and two stocks I can talk about',
];

function loadChecks(): boolean[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? (JSON.parse(raw) as boolean[]) : [];
    return checklistItems.map((_, i) => Boolean(parsed[i]));
  } catch {
    return checklistItems.map(() => false);
  }
}

const pyTasks: { task: string; hint: string }[] = [
  { task: 'Given a DataFrame of daily closes (dates × tickers), return the tickers whose close has not changed for 3 days running.', hint: 'px.diff().eq(0).rolling(3).sum().iloc[-1].ge(3) → index of True values' },
  { task: 'Given fills (order_id, qty, price), compute each order’s VWAP and total quantity.', hint: 'fills.assign(n=fills.qty*fills.price).groupby("order_id").agg(qty=("qty","sum"), n=("n","sum")).eval("vwap = n / qty")' },
  { task: 'Given positions and targets (ticker-indexed Series), list tickers where the sign differs or the size is off by more than 1%.', hint: '(np.sign(pos) != np.sign(tgt)) | ((pos - tgt).abs() > 0.01 * tgt.abs())' },
  { task: 'Back-adjust a close series for a 2-for-1 split effective on a given date.', hint: 'px.loc[px.index < d] *= 0.5' },
  { task: 'Outer-merge our trades with the broker’s on exec_id and count breaks by type.', hint: 'pd.merge(..., how="outer", indicator=True), then np.select (see Module 8)' },
];

export default function Career() {
  const [checks, setChecks] = useState<boolean[]>(() => checklistItems.map(() => false));
  useEffect(() => setChecks(loadChecks()), []);
  const toggleCheck = (i: number) =>
    setChecks((c) => {
      const next = c.map((v, j) => (j === i ? !v : v));
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      } catch {
        /* storage unavailable: the checklist still works for this visit */
      }
      return next;
    });

  const [topic, setTopic] = useState('all');
  const [level, setLevel] = useState<'all' | 'core' | 'stretch'>('all');
  const [query, setQuery] = useState('');
  const shown = useMemo(
    () => interviewQuestions.filter((q) => (topic === 'all' || q.topic === topic) && (level === 'all' || q.level === level) && (!query || (q.q + ' ' + q.a).toLowerCase().includes(query.toLowerCase()))),
    [topic, level, query],
  );
  const [drill, setDrill] = useState<number | null>(null);
  const nextDrill = () =>
    setDrill((d) => {
      if (shown.length <= 1) return 0;
      let k = Math.floor(Math.random() * shown.length);
      if (k === d) k = (k + 1) % shown.length;
      return k;
    });
  const topics = [...lessons.map((l) => l.id), ...Object.keys(extraTopics)].filter((t) => interviewQuestions.some((q) => q.topic === t));
  const [shownHints, setShownHints] = useState<Set<number>>(new Set());

  return (
    <article>
      <LessonHeader id="career" />

      <Section title="1. The role, decoded">
        <p>
          An operations analyst ad at a systematic equity fund reads like a list of duties. Each line is a concrete daily task;
          here is what it means and where this course covers it.
        </p>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th className="wrap">The ad says</th><th className="wrap">On the desk it means</th><th>Study</th></tr></thead>
            <tbody>
              {adLines.map(([a, b, path]) => (
                <tr key={a}>
                  <td className="wrap">{a}</td>
                  <td className="wrap">{b}</td>
                  <td><Link to={path}>Module {lessons.find((l) => l.path === path)?.number}</Link></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <Note title="“Diligent, disciplined and detail-oriented”">
          In operations these are not soft words. They mean checking the thing you were sure about, writing down what you did,
          following the procedure at 22:30 as carefully as at 09:00, and saying “I made a mistake” within minutes. Bring a
          concrete example of each.
        </Note>
      </Section>

      <Section title="2. What the process usually looks like">
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Stage</th><th className="wrap">What they test</th><th className="wrap">How to prepare</th></tr></thead>
            <tbody>
              <tr><td>CV, cover letter, transcripts</td><td className="wrap">Quantitative grades, Python, interest in markets, care in the application itself</td><td className="wrap">Tie your thesis or projects to data and markets; no typos (they are testing detail)</td></tr>
              <tr><td>Online tests</td><td className="wrap">Numeracy, logical reasoning, sometimes a timed Python or SQL task</td><td className="wrap">The drill and Python warm-up below; accuracy first</td></tr>
              <tr><td>First interview</td><td className="wrap">Motivation, the shift pattern, understanding of the role</td><td className="wrap">Behavioural questions; know the pipeline (Module 0)</td></tr>
              <tr><td>Case / technical</td><td className="wrap">A live scenario: “P&amp;L is −$400k, why?”, a recon exercise, a data set to clean</td><td className="wrap">Modules 4–8; think out loud, structure first</td></tr>
              <tr><td>Team and final</td><td className="wrap">Fit with the team; how you handle pressure and ownership</td><td className="wrap">Questions to ask; your stories; energy</td></tr>
            </tbody>
          </table>
        </div>
        <OnTheJob>
          In a case interview, structure beats speed: “first I would check whether it is real or a data issue, then size it,
          then contain it, then find the cause.” Say the structure, then fill it in. That is also exactly how a good escalation sounds.
        </OnTheJob>
      </Section>

      <Section title="3. The numeracy drill">
        <p>
          A 90-second round across basis points, P&amp;L, splits, dividends, VWAP, exposures, percentages and deal spreads.
          Type answers and press Enter; 25k, −1500 and 1.5m work. Do one round every day for a week before the interview.
        </p>
        <MentalDrill seconds={90} />
        <TryThis
          items={[
            'Say the working out loud while you answer: “one cent on fifty is two bp, times five, ten bp”.',
            'Turn off everything except splits and dividends if those are your weak spots.',
          ]}
        />
      </Section>

      <Section title="4. Python warm-up">
        <p>Write each in pandas, then reveal the one-line hint. These are the shapes of real ops tasks.</p>
        <ol>
          {pyTasks.map((t, i) => (
            <li key={t.task} style={{ marginBottom: 10 }}>
              {t.task}{' '}
              {shownHints.has(i) ? <pre className="note-out" style={{ marginTop: 6 }}>{t.hint}</pre> : <button type="button" className="link-button" onClick={() => setShownHints((s) => new Set(s).add(i))}>Show hint</button>}
            </li>
          ))}
        </ol>
      </Section>

      <Section title="5. Skills checklist">
        <p className="muted">Ticks are saved in this browser only.</p>
        <ul className="checklist">
          {checklistItems.map((item, i) => (
            <li key={item}>
              <input type="checkbox" id={`chk-${i}`} checked={checks[i]} onChange={() => toggleCheck(i)} />
              <label htmlFor={`chk-${i}`}>{item}</label>
            </li>
          ))}
        </ul>
        <p>
          <strong>{checks.filter(Boolean).length} / {checklistItems.length}</strong> done.
        </p>
      </Section>

      <Section title="6. Interview question bank">
        <p>
          All {interviewQuestions.length} questions from the course. Answer out loud, in under a minute, before revealing the model
          answer. Use the drill to get them in random order.
        </p>
        <div className="career-filters">
          <select value={topic} onChange={(e) => { setTopic(e.target.value); setDrill(null); }} aria-label="Filter by topic" className="search" style={{ flex: '0 1 280px', minWidth: 0 }}>
            <option value="all">All topics</option>
            {topics.map((t) => <option key={t} value={t}>{topicLabel(t)}</option>)}
          </select>
          <Toggle value={level} onChange={(v) => { setLevel(v); setDrill(null); }} options={[{ value: 'all', label: 'All' }, { value: 'core', label: 'First round' }, { value: 'stretch', label: 'Stretch' }]} />
          <input className="search" type="search" placeholder="Search questions…" value={query} onChange={(e) => { setQuery(e.target.value); setDrill(null); }} />
          <button type="button" className="button" onClick={nextDrill} disabled={shown.length === 0}>
            {drill === null ? 'Start a drill' : 'Next random question'}
          </button>
          {drill !== null && <button type="button" className="link-button" onClick={() => setDrill(null)}>Show all</button>}
        </div>
        {shown.length === 0 && <p className="muted">No questions match.</p>}
        {drill !== null && shown[drill] ? (
          <InterviewCard key={shown[drill].q} q={shown[drill].q} a={shown[drill].a} level={shown[drill].level} topicLabel={topicLabel(shown[drill].topic)} />
        ) : (
          shown.map((x) => <InterviewCard key={x.q} q={x.q} a={x.a} level={x.level} topicLabel={topicLabel(x.topic)} />)
        )}
      </Section>

      <Section title="7. A four-week plan">
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Week</th><th className="wrap">Learn</th><th className="wrap">Do</th></tr></thead>
            <tbody>
              <tr><td>1</td><td className="wrap"><Link to="/basics">Modules 0</Link>–<Link to="/statarb">3</Link></td><td className="wrap">Daily drill; follow 5 stocks every morning (price, news, next event); write your “why this role” story</td></tr>
              <tr><td>2</td><td className="wrap"><Link to="/data">Modules 4</Link>–<Link to="/risk">6</Link></td><td className="wrap">Download real daily prices for 50 stocks and write the Module 4 checks in pandas; find a real split in the data</td></tr>
              <tr><td>3</td><td className="wrap"><Link to="/corpactions">Modules 7</Link>–<Link to="/eventrisk">9</Link></td><td className="wrap">Build a two-file reconciliation; write three risk notes on real stocks with upcoming events</td></tr>
              <tr><td>4</td><td className="wrap">Question bank and cases</td><td className="wrap">Mock interviews with the drill above; practise the “P&amp;L is −$400k” case out loud; prepare questions</td></tr>
            </tbody>
          </table>
        </div>
        <Example title="Good questions to ask them">
          <ul style={{ margin: '4px 0 0', paddingLeft: 20 }}>
            <li>What does the first month look like, and when do new analysts cover a shift alone?</li>
            <li>Which checks are automated today, and which would you most like to automate next?</li>
            <li>What was the last incident the team caught, and what changed afterwards?</li>
            <li>How does the team work with the quants and developers when a check finds a model or data problem?</li>
          </ul>
        </Example>
        <Note title="Use your own work">
          A quantitative thesis, a Python project, or this course’s code is a good talking point. Be ready to explain one data
          problem you found and fixed, in plain words, in under a minute.
        </Note>
      </Section>

      <Takeaways
        items={[
          'Every line of the ad is a daily task: data checks, live monitoring, risk, event screening, corporate actions, reconciliation.',
          'Expect numeracy and Python tests and a live case; structure your answer before filling it in.',
          'Detail and early escalation are the core traits; bring stories that prove them.',
          'Know the week’s markets and a few stocks with upcoming events.',
          'Practise the arithmetic and the pandas until they are automatic.',
        ]}
      />
      <LessonFooter id="career" />
    </article>
  );
}
