import { Link } from 'react-router-dom';
import { lessons } from '../lessons';

export function Home() {
  return (
    <div className="home">
      <header className="hero">
        <h1>Equity Trading Ops Lab</h1>
        <p>
          An interactive course for anyone starting as an operations or trading analyst at a systematic equity fund: the
          kind of firm where machine-learning and statistical-arbitrage models choose the trades, and a team of people makes
          sure they trade as intended across Europe, the US and Asia. It covers how equity markets work, the strategies, and,
          above all, the job: validating model inputs, monitoring live orders, P&amp;L and risk, handling corporate actions,
          reconciling with brokers and flagging event risk. Every model is built from scratch in this app’s code, every idea
          comes with something you can push around, and every module ends with the interview questions it prepares you for.
        </p>
      </header>

      <section className="section">
        <h2>How to use this</h2>
        <ol className="how">
          <li>
            <strong>New to systematic trading? Start with <Link to="/basics">Module 0</Link>.</strong> It explains what the fund
            does, the pipeline from data to settled trade, and what the analyst does on the early and late shifts.
          </li>
          <li>
            <strong>Go in order.</strong> Modules 1–3 are the background: market structure, financial statements and news, and
            stat arb. Modules 4–9 are the job, in the order of the trading day: input data, live monitoring, P&amp;L and risk,
            corporate actions, post-trade, and event risk. Module 10 turns it into an interview.
          </li>
          <li>
            <strong>Do the arithmetic yourself.</strong> Basis points, P&amp;L, split adjustments and exposures come up in every
            numeracy test. Use the drill in <Link to="/career">Module 10</Link> every day for a week before the interview.
          </li>
          <li>
            <strong>Use the Interview corner.</strong> Answer out loud before you reveal the model answer. All questions are
            collected on the <Link to="/career">career page</Link>.
          </li>
          <li>
            <strong>Read the code.</strong> The "In the code" boxes link to the model files in <code>src/models/</code>: the
            order book and auction, the pairs backtest, the data checks, the execution simulator, the risk limits, and the
            reconciliation. Each has a pandas version in the lessons.
          </li>
          <li>
            <strong>Forgot a term?</strong> Desk jargon is in the <Link to="/glossary">glossary</Link>; hover any underlined word.
          </li>
        </ol>
      </section>

      <section className="section">
        <h2>Modules</h2>
        <div className="cards">
          {lessons.map((l) => (
            <Link key={l.id} to={l.path} className="card">
              <div className="card-num">Module {l.number}</div>
              <div className="card-title">{l.title}</div>
              <div className="card-summary">{l.summary}</div>
            </Link>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Map of the course</h2>
        <div className="roadmap">
          <div><strong>The seat</strong><span>Systematic funds · the pipeline · brokers and prime brokers · the shift pattern</span></div>
          <div><strong>The markets</strong><span>Order books · auctions · spreads and impact · financial statements · earnings and news</span></div>
          <div><strong>The strategies</strong><span>Stat arb · pairs and residuals · z-scores · half-life · when models break</span></div>
          <div><strong>Before the open</strong><span>Data validation · stale prices · unadjusted splits · look-ahead · corporate actions</span></div>
          <div><strong>During the day</strong><span>Orders and fills · VWAP, TWAP, POV · slippage · alerts · exposure and limits · P&amp;L</span></div>
          <div><strong>After the close</strong><span>Trade breaks · position recon · settlement T+1/T+2 · event-risk screening</span></div>
          <div><strong>Getting the job</strong><span>The ad decoded · numeracy drill · Python warm-up · 35+ interview questions</span></div>
        </div>
        <p className="muted">
          Recommended companion reading: Larry Harris, <em>Trading and Exchanges</em> (market structure); Robert Kissell,{' '}
          <em>The Science of Algorithmic Trading and Portfolio Management</em> (execution); Ernest Chan,{' '}
          <em>Algorithmic Trading</em> (mean reversion in practice); Avellaneda &amp; Lee, “Statistical arbitrage in the US
          equities market” (2010); Wes McKinney, <em>Python for Data Analysis</em> (pandas).
        </p>
      </section>
    </div>
  );
}
