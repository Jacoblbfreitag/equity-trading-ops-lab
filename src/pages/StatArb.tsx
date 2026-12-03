import { useMemo, useState } from 'react';
import { Chart, line, palette } from '../components/Chart';
import { TexBlock } from '../components/Formula';
import { Playground, Slider, Stats, Toggle } from '../components/Controls';
import { CodeRef, Example, InPlainWords, InterviewCorner, LessonFooter, LessonHeader, Note, OnTheJob, Quiz, Section, Symbols, Takeaways, Term, TryThis } from '../components/Lesson';
import { backtestZ, halfLife, rollingZ, simulatePair } from '../models/statarb';

const DAYS = 500;
const days = Array.from({ length: DAYS }, (_, i) => i);

export default function StatArb() {
  const [kappa, setKappa] = useState(0.1);
  const [sigma, setSigma] = useState(0.012);
  const [seed, setSeed] = useState(7);
  const [shock, setShock] = useState<'none' | 'bid'>('none');
  const [win, setWin] = useState(60);
  const [entry, setEntry] = useState(2);
  const [exit, setExit] = useState(0.5);
  const [stop, setStop] = useState(4);
  const [cost, setCost] = useState(10);

  const sim = useMemo(() => simulatePair({ days: DAYS, seed, kappa, sigma, breakDay: shock === 'bid' ? 320 : -1, breakJump: 0.07, breakDrift: 0.005 }), [seed, kappa, sigma, shock]);
  const z = useMemo(() => rollingZ(sim.spread, win), [sim, win]);
  const bt = backtestZ(sim.spread, z, entry, exit, stop, cost);
  const hl = halfLife(shock === 'bid' ? sim.spread.slice(0, 320) : sim.spread);

  return (
    <article>
      <LessonHeader id="statarb" />

      <Section title="1. The idea">
        <InPlainWords>
          Two Nordic banks, two chip makers, two shipping companies: stocks in the same business are hit by the same news
          about rates, demand or oil, so they move together. Sometimes one runs ahead for no lasting reason, perhaps because a
          big fund was selling it. <Term name="Statistical arbitrage">Statistical arbitrage</Term> buys the laggard and sells
          the leader and waits for the gap to close. Each trade is a small bet that wins slightly more often than it loses;
          the edge comes from making thousands of them with the market hedged out. The simplest version is a{' '}
          <Term name="Pairs trading">pairs trade</Term>; real funds trade the <Term name="Residual return">residual</Term> of
          each stock against its sector and factors, but the mechanics are the same.
        </InPlainWords>
        <TexBlock>{String.raw`s_t = \ln A_t - \beta \ln B_t, \qquad z_t = \frac{s_t - \bar s_{t,w}}{\hat\sigma_{t,w}}`}</TexBlock>
        <Symbols
          items={[
            [String.raw`s_t`, 'the spread: log price of stock A minus β times log price of B (here β = 1)'],
            [String.raw`\bar s_{t,w},\ \hat\sigma_{t,w}`, 'mean and standard deviation of the spread over the last w days'],
            [String.raw`z_t`, <>the <Term name="z-score">z-score</Term>: how unusual today’s spread is</>],
          ]}
        />
      </Section>

      <Section title="2. Trade the spread">
        <p>
          The rule: when z rises above the entry level, short the spread (sell A, buy B); when it falls below −entry, buy it.
          Close when |z| falls back below the exit level. If |z| keeps widening past the stop, get out: the relationship may be
          broken.
        </p>
        <Playground
          controls={
            <>
              <Slider label="Mean-reversion speed κ (per day)" value={kappa} min={0} max={0.3} step={0.01} onChange={setKappa} />
              <Slider label="Spread volatility (daily)" value={sigma} min={0.004} max={0.03} step={0.001} onChange={setSigma} format={(v) => `${(v * 100).toFixed(1)}%`} />
              <Slider label="z-score window (days)" value={win} min={10} max={120} step={5} onChange={setWin} />
              <Slider label="Entry |z|" value={entry} min={0.5} max={3.5} step={0.1} onChange={setEntry} format={(v) => v.toFixed(1)} />
              <Slider label="Exit |z|" value={exit} min={0} max={1.5} step={0.1} onChange={setExit} format={(v) => v.toFixed(1)} />
              <Slider label="Stop |z|" value={stop} min={2.5} max={8} step={0.25} onChange={setStop} format={(v) => v.toFixed(2)} />
              <Slider label="Round-trip cost per entry/exit" value={cost} min={0} max={40} step={1} onChange={setCost} format={(v) => `${v}bp`} />
              <Slider label="Random seed" value={seed} min={1} max={40} step={1} onChange={setSeed} />
              <Toggle label="Event" value={shock} onChange={setShock} options={[{ value: 'none', label: 'Normal' }, { value: 'bid', label: 'Takeover bid on day 320' }]} />
            </>
          }
        >
          <Stats
            items={[
              { label: 'Trades', value: String(bt.trades), hint: `${bt.stops} stopped out` },
              { label: 'Cumulative P&L', value: `${(bt.pnl[bt.pnl.length - 1] * 100).toFixed(1)}%`, hint: 'per unit of spread position' },
              { label: 'Half-life', value: Number.isFinite(hl) ? `${hl.toFixed(1)} days` : 'no reversion', hint: shock === 'bid' ? 'estimated before the bid' : undefined },
            ]}
          />
          <Chart data={[line(days, sim.a, 'Stock A'), line(days, sim.b, 'Stock B')]} height={240} y="Price" />
          <Chart
            data={[
              line(days, z as number[], 'z-score', { connectgaps: false }),
              { x: days, y: bt.position, name: 'Position (+1 long spread, −1 short)', type: 'scatter', mode: 'lines', line: { shape: 'hv', color: palette[2] }, yaxis: 'y2' },
            ]}
            layout={{
              yaxis2: { overlaying: 'y', side: 'right', range: [-1.5, 1.5], title: { text: 'Position' }, showgrid: false },
              shapes: [entry, -entry].map((y) => ({ type: 'line', xref: 'paper', x0: 0, x1: 1, y0: y, y1: y, line: { dash: 'dot', color: '#c2453c', width: 1 } })),
            }}
            height={260}
            y="z"
          />
          <Chart data={[line(days, bt.pnl.map((v) => v * 100), 'Cumulative P&L (%)')]} height={220} x="Day" y="%" />
        </Playground>
        <TryThis
          items={[
            'Set κ to 0 (no mean reversion). The z-score still crosses ±2 often, the rule still trades, and the P&L is a random walk minus costs. A z-score alone does not prove a relationship.',
            'Raise costs to 30bp. Strategies with many small trades are destroyed by costs: execution quality (Module 5) is part of the strategy.',
            'Switch on the takeover bid. Stock A jumps 7% on day 320 and keeps climbing for weeks as the bid is raised. To the model it looks ever more “expensive”, so it keeps shorting it: watch the P&L give back most of the year’s gains. A tighter stop limits the damage; flagging the bid and excluding the stock avoids it.',
          ]}
        />
        <CodeRef file="src/models/statarb.ts">simulatePair(), rollingZ() and backtestZ() hold the logic.</CodeRef>
      </Section>

      <Section title="3. How fast does it revert?">
        <p>
          A spread that closes in a few days can be traded often; one that takes a year is not worth the risk. The{' '}
          <Term name="Half-life">half-life</Term> comes from a one-line regression:
        </p>
        <TexBlock>{String.raw`\Delta s_t = a + b\, s_{t-1} + \varepsilon_t, \qquad t_{1/2} = -\frac{\ln 2}{\ln(1+b)} \approx \frac{0.69}{|b|}`}</TexBlock>
        <Example>
          If b = −0.10, the spread loses 10% of its deviation each day, and the half-life is −ln 2 / ln 0.9 = 6.6 days. Set
          κ = 0.10 above and compare with the estimate. With b close to 0 the spread is a random walk and has no half-life: the
          two stocks are not <Term name="Cointegration">cointegrated</Term>.
        </Example>
        <Note title="Why stat arb needs operations">
          The models are calibrated on normal behaviour. They cannot see that a stock has a bid on it, is about to be added to
          an index, faces a drug-approval decision tomorrow, or has had a split that the data vendor did not apply. To the model,
          each of these looks like an attractive deviation. That is the link between this module and Modules 4, 7 and 9.
          A sudden structural change is called a <Term name="Regime change">regime change</Term>, and stat-arb books can lose
          a lot when many funds hold the same trades and unwind together, as in the “quant quake” of August 2007.
        </Note>
        <OnTheJob>
          You will not design signals in this role, but you will be the first to see when a stock behaves oddly. Learn the
          question that matters: “Is there a reason this stock should not behave like its peers today?” If yes, flag it.
        </OnTheJob>
      </Section>

      <Section title="4. In pandas">
        <pre className="note-out">{`import numpy as np, pandas as pd
spread = np.log(px["A"]) - beta * np.log(px["B"])
z = (spread - spread.rolling(60).mean()) / spread.rolling(60).std()

# half-life from an AR(1) regression
ds, lag = spread.diff().dropna(), spread.shift(1).dropna()
b = np.polyfit(lag.loc[ds.index], ds, 1)[0]
half_life = -np.log(2) / np.log(1 + b)`}</pre>
      </Section>

      <Takeaways
        items={[
          'Stat arb buys laggards and sells leaders among related stocks, betting that gaps close, with the market hedged out.',
          'The z-score says how unusual a spread is; entry, exit and stop levels turn it into a rule.',
          'The half-life measures how fast a spread mean-reverts; without reversion there is no strategy.',
          'Many small trades make costs and execution central.',
          'Events (bids, approvals, index changes, unadjusted splits) break the relationship. Spotting them is ops’ job.',
        ]}
      />
      <InterviewCorner id="statarb" />
      <Quiz
        questions={[
          {
            q: 'The spread’s z-score is +2.5 and the entry level is 2. The rule says…',
            options: ['Buy A, sell B', 'Sell A, buy B', 'Do nothing', 'Buy both'],
            answer: 1,
            why: 'A positive z means A is expensive relative to B: short the spread, sell A and buy B.',
          },
          {
            q: 'An AR(1) regression gives b = −0.05. The half-life is about…',
            options: ['5 days', '14 days', '20 days', '50 days'],
            answer: 1,
            why: '−ln 2 / ln(0.95) = 13.5 days, close to 0.69 / 0.05 = 13.9.',
          },
          {
            q: 'One stock in a pair receives a cash takeover bid at a 30% premium. The stat-arb model will most likely…',
            options: ['Ignore it', 'Buy more of the target', 'Short the target as “expensive” vs its peer', 'Close the trade at a profit'],
            answer: 2,
            why: 'The model sees a huge positive deviation and wants to sell it. The gap will not close, because the price is now pinned to the offer. Exclude the name.',
          },
        ]}
      />
      <LessonFooter id="statarb" />
    </article>
  );
}
