import { useState } from 'react';
import { Chart, palette } from '../components/Chart';
import { Playground, Slider, Stats, Toggle } from '../components/Controls';
import { CodeRef, InPlainWords, InterviewCorner, LessonFooter, LessonHeader, Note, OnTheJob, Quiz, Section, Takeaways, Term, TryThis } from '../components/Lesson';
import { hhmm, sessions } from '../models/market';

const pipeline: [string, string, string][] = [
  ['Data', 'Prices, volumes, fundamentals, news and corporate actions arrive overnight and intraday', 'Validate inputs: complete, plausible, correctly timed (Module 4)'],
  ['Signals', 'Models turn data into a forecast for each stock: stat-arb residuals, news sentiment, earnings effects', 'Check signals ran, on the right universe, with no extreme outliers'],
  ['Targets', 'An optimiser combines signals with risk limits and trading costs into target positions', 'Check targets respect limits; exclude names with event risk (Module 9)'],
  ['Orders', 'Target minus current position becomes orders; pre-trade checks; sent to brokers over FIX', 'Watch strategy status, rejects and cancels (Module 5)'],
  ['Fills', 'Broker algorithms work the orders; fills come back and update positions', 'Watch fill rates, slippage, overfills (Module 5)'],
  ['P&L & risk', 'Positions are marked live; exposures checked against limits', 'Monitor P&L, exposure, unintended positions; escalate (Module 6)'],
  ['Post-trade', 'Executions matched with brokers, allocated, given up to the prime broker', 'Reconcile, fix breaks, bookings (Module 8)'],
  ['Settlement', 'Shares and cash change hands T+1 (US) or T+2 (Europe)', 'Chase fails, check corporate-action entitlements (Modules 7–8)'],
];

type Shift = 'early' | 'late';
const shiftPlan: Record<Shift, [string, string][]> = {
  early: [
    ['06:30', 'Log in. Overnight Asia session: any fills, rejects or halts? Read the overnight news and corporate-action feed.'],
    ['07:00', 'Morning data checks: prices, volumes, splits and dividends applied, news feed timestamps, universe changes.'],
    ['07:45', 'Signals and targets produced. Sanity-check sizes, exclusions and event flags; sign off the start of trading.'],
    ['08:50', 'Opening auction orders in; watch the uncross.'],
    ['09:00', 'Europe continuous trading: watch strategy status, fills, rejects, P&L and exposure.'],
    ['11:00', 'Yesterday’s breaks: chase the broker, fix bookings, confirm settlements due today.'],
    ['15:30', 'US opens. Hand over to the late shift with a written log of open issues.'],
  ],
  late: [
    ['13:00', 'Read the early shift’s log. Check US pre-market news, earnings and corporate actions.'],
    ['15:30', 'US open: the busiest 30 minutes. Fill rates, rejects, spreads, slippage.'],
    ['17:30', 'European closing auction: imbalances, auction fills, end-of-day positions for Europe.'],
    ['18:00', 'European post-trade: match executions with brokers; first pass on breaks.'],
    ['20:00', 'US afternoon: P&L explain, risk vs limits, event screen for tomorrow.'],
    ['22:00', 'US close and closing cross. Final positions vs targets.'],
    ['22:30', 'US reconciliation (T+1 means it must be matched tonight). Write the log for the morning.'],
  ],
};

export default function Basics() {
  const [shift, setShift] = useState<Shift>('early');
  // ── How many stocks can one person watch? ──
  const [stocks, setStocks] = useState(3000);
  const [ordersPer, setOrdersPer] = useState(20);
  const [errRate, setErrRate] = useState(0.05);
  const orders = stocks * ordersPer;
  const problems = (orders * errRate) / 100;

  const ys = sessions.map((s) => s.region);
  return (
    <article>
      <LessonHeader id="basics" />

      <Section title="1. What a systematic equity fund does">
        <InPlainWords>
          A traditional fund manager reads reports, meets companies and decides to buy a stock. A{' '}
          <Term name="Systematic trading">systematic</Term> fund writes that judgement down as models. Some read financial news
          with machine learning and score it; some look for stocks that have drifted away from similar stocks and bet on them
          coming back (<Term name="Statistical arbitrage">statistical arbitrage</Term>). Every day the models produce a{' '}
          <Term name="Signal">signal</Term> for thousands of stocks, the signals become{' '}
          <Term name="Target position">target positions</Term>, and the trading system buys and sells to get there. No one
          decides to buy Pharmex today. But someone has to make sure that what the system is about to do is what it was designed
          to do. That is the operations analyst.
        </InPlainWords>
        <p>
          The fund trades through <Term name="Executing broker">executing brokers</Term>, who work its orders in the market, and
          holds its positions at a <Term name="Prime broker">prime broker</Term>, who lends it shares to sell short and settles
          its trades. Because most strategies are long some stocks and short others, the fund earns from the difference between
          them, not from the market going up.
        </p>
      </Section>

      <Section title="2. The pipeline, and your job at each step">
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>Step</th><th className="wrap">What happens</th><th className="wrap">What ops checks</th></tr></thead>
            <tbody>
              {pipeline.map(([a, b, c]) => <tr key={a}><td><strong>{a}</strong></td><td className="wrap">{b}</td><td className="wrap">{c}</td></tr>)}
            </tbody>
          </table>
        </div>
        <Note title="Why every step needs a human check">
          Each step is automated and tested, and each can still fail in ways the code did not foresee: a vendor sends prices
          without a split adjustment, a broker session drops, a stock is halted, an order is filled twice. In 2012 Knight Capital
          lost about $440m in 45 minutes because old code was accidentally switched on in one server. The controls in this
          course exist because of failures like that.
        </Note>
      </Section>

      <Section title="3. Three continents, two shifts">
        <p>
          The fund trades whenever a market it covers is open. In Copenhagen time Tokyo trades in the early hours, Europe from
          09:00 to 17:30, and the US from 15:30 to 22:00. That is why the role rotates between early mornings and late
          evenings.
        </p>
        <Chart
          height={220}
          data={sessions.map((s, i) => ({
            type: 'bar',
            orientation: 'h',
            y: [ys[i]],
            x: [(s.close - s.open) / 60],
            base: [s.open / 60],
            marker: { color: palette[i] },
            name: s.region,
            hovertemplate: `${s.region}: ${hhmm(s.open)}–${hhmm(s.close)} CET<br>${s.note}<extra></extra>`,
          }))}
          layout={{ showlegend: false, barmode: 'overlay', hovermode: 'closest', xaxis: { range: [0, 24], dtick: 2, title: { text: 'Copenhagen time (hours)' } } }}
        />
        <Toggle label="Shift" value={shift} onChange={setShift} options={[{ value: 'early', label: 'Early shift' }, { value: 'late', label: 'Late shift' }]} />
        <ul className="timeline" style={{ marginTop: 12 }}>
          {shiftPlan[shift].map(([t, s]) => <li key={t}><time>{t}</time>{s}</li>)}
        </ul>
        <OnTheJob>
          The handover log between shifts is one of the most important documents you write: what happened, what is still open,
          who was told. Write it so that someone who was not there can act on it at 06:30 without calling you.
        </OnTheJob>
      </Section>

      <Section title="4. Why monitoring has to be automated, too">
        <p>
          A large systematic fund can send hundreds of thousands of orders a day. Even a tiny error rate is a lot of problems,
          which is why the analyst’s job is as much about building and tuning checks (in Python) as about watching screens.
        </p>
        <Playground
          controls={
            <>
              <Slider label="Stocks traded" value={stocks} min={200} max={8000} step={100} onChange={setStocks} format={(v) => v.toLocaleString('en-US')} />
              <Slider label="Child orders per stock per day" value={ordersPer} min={1} max={100} step={1} onChange={setOrdersPer} />
              <Slider label="Orders needing a look" value={errRate} min={0.01} max={1} step={0.01} onChange={setErrRate} format={(v) => `${v.toFixed(2)}%`} />
            </>
          }
        >
          <Stats
            items={[
              { label: 'Orders per day', value: orders.toLocaleString('en-US') },
              { label: 'Orders needing a look', value: Math.round(problems).toLocaleString('en-US') },
              { label: 'Per trading hour (13h)', value: (problems / 13).toFixed(0), hint: 'Too many to check by hand: group and rank alerts' },
            ]}
          />
        </Playground>
        <TryThis
          items={[
            'At 3,000 stocks, 20 orders each and 0.05%: how many alerts an hour? Could you read each one?',
            'Now ask: which of those alerts matter? A reject on a $2,000 child order is not the same as an overfill on a $2m position. Ranking by money at risk is the core idea of Modules 5 and 6.',
          ]}
        />
        <CodeRef file="src/models/market.ts">The session hours used in the chart above.</CodeRef>
      </Section>

      <Takeaways
        items={[
          'A systematic fund turns data into signals, signals into target positions and targets into orders, automatically.',
          'Operations makes sure each step works as intended: inputs, orders, fills, P&L, risk, reconciliation and settlement.',
          'Brokers execute; the prime broker holds positions, lends shares and settles.',
          'Covering Asia, Europe and the US from Copenhagen means early and late shifts, and a good handover log.',
          'At this scale, monitoring is code: alerts must be grouped and ranked by what is at stake.',
        ]}
      />
      <InterviewCorner id="basics" />
      <Quiz
        questions={[
          {
            q: 'Who lends a fund the shares it sells short?',
            options: ['The exchange', 'The executing broker’s algorithm', 'Usually the prime broker', 'The company itself'],
            answer: 2,
            why: 'The prime broker holds the fund’s positions and arranges stock borrow for shorts, besides financing and settlement.',
          },
          {
            q: 'In Copenhagen winter time, when does US continuous trading run?',
            options: ['09:00–17:30', '15:30–22:00', '14:30–21:00', '01:00–07:30'],
            answer: 1,
            why: '09:30–16:00 in New York is 15:30–22:00 CET. (For a few weeks in March and October/November the gap is 5 hours, not 6, because the US and Europe change clocks on different dates.)',
          },
          {
            q: 'Which is NOT an operations analyst’s task at a systematic fund?',
            options: ['Checking that splits are applied to model input prices', 'Choosing which stocks to buy today', 'Escalating a sudden rise in rejected orders', 'Fixing a trade break with a broker'],
            answer: 1,
            why: 'The models choose the stocks. Ops checks the inputs and outputs and makes sure the trading happens as designed, and can pause or exclude names under agreed procedures.',
          },
        ]}
      />
      <LessonFooter id="basics" />
    </article>
  );
}
