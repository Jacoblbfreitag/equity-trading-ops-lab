import { useState } from 'react';
import { Chart, line, palette } from '../components/Chart';
import { TexBlock } from '../components/Formula';
import { Playground, Slider, Stats, Toggle } from '../components/Controls';
import { CodeRef, Example, InPlainWords, InterviewCorner, LessonFooter, LessonHeader, Note, OnTheJob, Quiz, Section, Symbols, Takeaways, Term, TryThis } from '../components/Lesson';
import { liveAlerts, simulateExecution, type Algo } from '../models/execution';
import { hhmm } from '../models/market';

const bucketLabels = Array.from({ length: 17 }, (_, i) => hhmm(9 * 60 + i * 30 + 15));

const lifecycle: [string, string, string][] = [
  ['New', 'Strategy creates a parent order: buy 40,000 PHRX', 'Is the size sane vs the target and ADV?'],
  ['Pre-trade checks', 'Max size, price collar, position limit, restricted list, short-sale locate', 'Which check blocked it, and is the check right?'],
  ['Sent (FIX)', 'NewOrderSingle to the broker’s algo', 'Did the broker acknowledge it?'],
  ['Working', 'Algo sends child orders to exchanges and dark pools', 'Is it trading at the expected pace?'],
  ['Partially filled', 'Execution reports arrive with qty, price, venue', 'Fill rate, slippage, venue mix'],
  ['Filled / cancelled / expired', 'Order ends; unfilled remainder cancelled at the close', 'Position = target? Anything left over?'],
  ['Rejected', 'Broker or exchange refuses, with a reason', 'Read the reason; one stock or all?'],
];

export default function Execution() {
  const [algo, setAlgo] = useState<Algo>('vwap');
  const [sizePct, setSizePct] = useState(0.05);
  const [pov, setPov] = useState(0.1);
  const [drift, setDrift] = useState(30);
  const [vol, setVol] = useState(0.02);
  const [k, setK] = useState(0.5);
  const [start, setStart] = useState(0);
  const [seed, setSeed] = useState(4);
  const adv = 1_800_000;
  const shares = Math.round(sizePct * adv);
  const r = simulateExecution({ side: 1, shares, adv, algo, pov, vol, driftBp: drift, halfSpreadBp: 2, impactK: k, seed, startBucket: start });

  // ── Live monitor ──
  const [sent, setSent] = useState(2400);
  const [rejects, setRejects] = useState(6);
  const [cancels, setCancels] = useState(1700);
  const [fillPct, setFillPct] = useState(0.92);
  const [quiet, setQuiet] = useState(4);
  const [slip, setSlip] = useState(9);
  const alerts = liveAlerts({ ordersSent: sent, rejects, cancels, filledShares: fillPct * 1e6, targetShares: 1e6, minutesSinceLastFill: quiet, slippageBp: slip, expectedSlippageBp: 6 });

  return (
    <article>
      <LessonHeader id="execution" />

      <Section title="1. The life of an order">
        <InPlainWords>
          The strategy decides it wants 40,000 more shares of Pharmex. It does not send one order for 40,000; that would
          announce itself to the market and move the price. Instead an <Term name="Execution algorithm">execution
          algorithm</Term> slices it into hundreds of small child orders through the day. Each step of that journey sends a
          message (in the <Term name="FIX protocol">FIX</Term> format) and each can go wrong. Monitoring live trading means
          watching this <Term name="Order lifecycle">lifecycle</Term> for thousands of orders at once and noticing the ones
          that are not doing what they should.
        </InPlainWords>
        <div className="table-wrap">
          <table className="data">
            <thead><tr><th>State</th><th className="wrap">What happens</th><th className="wrap">What you watch</th></tr></thead>
            <tbody>{lifecycle.map(([a, b, c]) => <tr key={a}><td><strong>{a}</strong></td><td className="wrap">{b}</td><td className="wrap">{c}</td></tr>)}</tbody>
          </table>
        </div>
      </Section>

      <Section title="2. Working an order through the day">
        <p>
          Volume follows a U-shape: busy at the open, quiet at lunch, busiest into the close, with a spike in the closing auction.{' '}
          <Term name="VWAP">VWAP</Term> algorithms follow that curve, <Term name="TWAP">TWAP</Term> trades evenly in time, and{' '}
          <Term name="POV">POV</Term> trades a fixed share of whatever the market trades. Trading costs come from the spread and
          from <Term name="Market impact">market impact</Term>, which grows with the square root of your{' '}
          <Term name="Participation rate">participation</Term>.
        </p>
        <TexBlock>{String.raw`\text{cost}_i \;(\text{bp}) = \tfrac{1}{2}\text{spread} + k\,\sigma\sqrt{\frac{q_i}{V_i + q_i}}`}</TexBlock>
        <Symbols items={[[String.raw`q_i, V_i`, 'your shares and the market’s volume in interval i'], [String.raw`\sigma`, 'the stock’s daily volatility, in bp'], ['k', 'impact coefficient, fitted from the fund’s own trades (often 0.3–1)']]} />
        <Playground
          controls={
            <>
              <Toggle label="Algorithm" value={algo} onChange={setAlgo} options={[{ value: 'vwap', label: 'VWAP' }, { value: 'twap', label: 'TWAP' }, { value: 'pov', label: 'POV' }]} />
              <Slider label="Order size, % of ADV" value={sizePct} min={0.005} max={0.3} step={0.005} onChange={setSizePct} format={(v) => `${(v * 100).toFixed(1)}% (${Math.round(v * adv).toLocaleString('en-US')} sh)`} />
              {algo === 'pov' && <Slider label="POV rate" value={pov} min={0.02} max={0.3} step={0.01} onChange={setPov} format={(v) => `${(v * 100).toFixed(0)}%`} />}
              <Slider label="Price drift over the day" value={drift} min={-100} max={100} step={5} onChange={setDrift} format={(v) => `${v > 0 ? '+' : ''}${v}bp`} />
              <Slider label="Daily volatility" value={vol} min={0.005} max={0.05} step={0.001} onChange={setVol} format={(v) => `${(v * 100).toFixed(1)}%`} />
              <Slider label="Impact coefficient k" value={k} min={0} max={1.5} step={0.05} onChange={setK} />
              <Slider label="Start (half-hour bucket)" value={start} min={0} max={15} step={1} onChange={setStart} format={(v) => bucketLabels[v]} />
              <Slider label="Random seed" value={seed} min={1} max={30} step={1} onChange={setSeed} />
            </>
          }
        >
          <Stats
            items={[
              { label: 'Filled', value: `${((r.filled / shares) * 100).toFixed(0)}%`, hint: r.unfilled > 0 ? `${Math.round(r.unfilled).toLocaleString('en-US')} sh left at the close` : undefined },
              { label: <>Slippage vs <Term name="Arrival price">arrival</Term></>, value: `${r.vsArrivalBp.toFixed(1)}bp` },
              { label: 'Slippage vs VWAP', value: `${r.vsVwapBp.toFixed(1)}bp` },
              { label: <Term name="Implementation shortfall">Implementation shortfall</Term>, value: `${r.shortfall.bp.toFixed(1)}bp`, hint: `incl. ${((r.shortfall.opportunity / (r.arrival * shares)) * 1e4).toFixed(1)}bp opportunity cost` },
            ]}
          />
          <Chart
            data={[
              { x: bucketLabels, y: r.curve.map((c) => c * adv), name: 'Market volume', type: 'bar', marker: { color: '#d7dde5' } },
              { x: bucketLabels, y: r.child, name: 'Your child orders', type: 'bar', marker: { color: palette[0] } },
              line(bucketLabels, r.mid, 'Mid price', { yaxis: 'y2', line: { color: palette[1] } }),
            ]}
            layout={{ barmode: 'overlay', yaxis2: { overlaying: 'y', side: 'right', title: { text: 'Price' }, showgrid: false } }}
            x="Time (CET)"
            y="Shares"
          />
        </Playground>
        <TryThis
          items={[
            'Raise the order to 20% of ADV. Slippage rises, but less than in proportion: impact grows with the square root.',
            'With +60bp drift (the price is running away from a buyer), compare VWAP and POV at 25%. Faster trading pays more impact but less drift.',
            'Start the order at 15:15 with TWAP. It cannot finish: the unfilled shares show up as opportunity cost in the shortfall.',
            'Notice slippage vs VWAP is small even when slippage vs arrival is large. Matching VWAP is not the same as trading well.',
          ]}
        />
        <Example>
          A buy of 90,000 shares (5% of ADV) at an arrival price of 100.00 fills on average at 100.22. Slippage vs arrival is
          22bp, about $19,800 on a $9m order. If market VWAP was 100.18, slippage vs VWAP is 4bp: the algo did its job; most of
          the cost was the price drifting up during the day.
        </Example>
        <CodeRef file="src/models/execution.ts">volumeCurve(), simulateExecution() and implementationShortfall().</CodeRef>
      </Section>

      <Section title="3. The live monitor">
        <p>
          On the desk you do not watch individual orders; you watch statistics per strategy, broker and stock, and act on
          alerts. Set the numbers for one strategy’s morning and see which alerts fire.
        </p>
        <Playground
          controls={
            <>
              <Slider label="Orders sent" value={sent} min={100} max={5000} step={100} onChange={setSent} />
              <Slider label="Rejects" value={rejects} min={0} max={400} step={1} onChange={setRejects} />
              <Slider label="Cancels" value={cancels} min={0} max={5000} step={50} onChange={setCancels} />
              <Slider label="Filled, % of target so far" value={fillPct} min={0.3} max={1.1} step={0.01} onChange={setFillPct} format={(v) => `${(v * 100).toFixed(0)}%`} />
              <Slider label="Minutes since last fill" value={quiet} min={0} max={60} step={1} onChange={setQuiet} />
              <Slider label="Slippage so far" value={slip} min={-10} max={60} step={1} onChange={setSlip} format={(v) => `${v}bp (6 expected)`} />
            </>
          }
        >
          <ul className="check-list">
            {alerts.map((a) => <li key={a.text} className={a.level === 'ok' ? 'ok' : 'bad'}>{a.level === 'escalate' ? '🔴 Escalate: ' : a.level === 'warn' ? '🟠 Look: ' : '✓ '}{a.text}</li>)}
          </ul>
        </Playground>
        <TryThis
          items={[
            'Push rejects to 150. Then ask: what would you check first? (The interview corner has a model answer.)',
            'Set filled to 104%. An overfill is an unintended position: it is not a “good fill rate”.',
            'Set 30 minutes with no fills at 70%: is the stock halted? Has the broker session dropped?',
          ]}
        />
        <Note title="Controls you must know">
          Every algorithmic trading firm in the EU must have <Term name="Pre-trade risk check">pre-trade controls</Term>, real-time
          monitoring and a <Term name="Kill switch">kill switch</Term> (MiFID II, RTS 6). Exchanges add their own:
          order-to-trade ratio limits, price collars and volatility interruptions. A <Term name="Reject">reject</Term> often
          means one of these did its job.
        </Note>
        <OnTheJob>
          When something looks wrong, the order is: contain (pause the stock or strategy if the procedure allows), inform
          (tell the trader or on-call quant now, with numbers), investigate, fix, write it up. Speed of escalation is the
          skill the ad means by “escalate issues quickly”.
        </OnTheJob>
      </Section>

      <Takeaways
        items={[
          'Orders pass through checks, a broker algo and many child orders; every state change is a FIX message you can monitor.',
          'VWAP follows the volume curve, TWAP the clock, POV a share of volume.',
          'Impact grows with the square root of participation; slower trading trades impact for drift risk.',
          'Measure slippage vs arrival (and implementation shortfall), not only vs VWAP.',
          'Watch rejects, cancels, fill pace, overfills and slippage; contain and escalate fast.',
        ]}
      />
      <InterviewCorner id="execution" />
      <Quiz
        questions={[
          {
            q: 'Fills: 3,000 @ 20.10 and 1,000 @ 20.30. Your average price is…',
            options: ['20.20', '20.15', '20.25', '20.12'],
            answer: 1,
            why: '(3,000 × 20.10 + 1,000 × 20.30) / 4,000 = 20.15.',
          },
          {
            q: 'You buy at an average 50.10; arrival price was 50.00. Slippage vs arrival is…',
            options: ['2bp', '10bp', '20bp', '0.1bp'],
            answer: 2,
            why: '0.10 / 50.00 = 0.002 = 20bp, a cost for a buyer.',
          },
          {
            q: 'If market impact scales with √participation, quadrupling the order size multiplies the cost per share by about…',
            options: ['1', '2', '4', '16'],
            answer: 1,
            why: '√4 = 2. The total cost (per share × shares) goes up 8×.',
          },
        ]}
      />
      <LessonFooter id="execution" />
    </article>
  );
}
