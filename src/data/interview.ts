/**
 * Interview question bank. Each lesson shows its own questions in an
 * "Interview corner"; the Career page shows all of them with filters.
 *   topic: a lesson id from src/lessons.ts, or 'behavioural' / 'markets' / 'python'
 *   level: 'core' = expect it in a first-round interview, 'stretch' = later rounds or a case interview
 *   a:     a model answer: what a good candidate would say, in about 30–60 seconds
 */
export interface InterviewQuestion {
  topic: string;
  level: 'core' | 'stretch';
  q: string;
  a: string;
}

export const extraTopics: Record<string, string> = {
  behavioural: 'Behavioural & fit',
  markets: 'Markets & your views',
  python: 'Python & data',
};

export const interviewQuestions: InterviewQuestion[] = [
  // ── Basics ──
  {
    topic: 'basics',
    level: 'core',
    q: 'What does an operations analyst at a systematic equity fund actually do?',
    a: 'Makes sure the algorithms trade as intended. Before the open: check that the input data is complete and plausible and that corporate actions are applied. During the day: watch strategy status, orders, fills, rejects, P&L and exposure against limits, and escalate anything unusual fast. After the close: reconcile our trades and positions with the brokers, fix breaks, and support booking and settlement. Plus looking ahead: flag stocks with events, such as M&A or a regulatory decision, that the models cannot see.',
  },
  {
    topic: 'basics',
    level: 'core',
    q: 'If the models choose the trades, why does the fund need people watching them?',
    a: 'Because a model only knows what is in its data and its rules. Data can be wrong, a broker connection can drop, a stock can be halted or taken over, a corporate action can be missed, and an order can be filled twice. Each of those can turn a well-tested strategy into an unintended position within minutes. Knight Capital lost about $440m in 45 minutes in 2012 from a deployment error. The ops desk is the human check that catches what the code does not, and the feedback loop that improves the code.',
  },
  {
    topic: 'basics',
    level: 'stretch',
    q: 'Walk me through the life of one trade, from data to settlement.',
    a: 'Overnight, prices, fundamentals and news arrive and are validated. The models compute signals; the optimiser turns them into target positions within risk limits; the difference from current positions becomes orders. The OMS runs pre-trade checks and sends them over FIX to an executing broker, whose algorithm slices them into child orders. Fills come back and update positions and P&L in real time. After the close we match our executions with the broker’s, the trades are allocated and given up to the prime broker, positions and cash are reconciled, and the trade settles T+1 in the US or T+2 in Europe.',
  },
  // ── Market ──
  {
    topic: 'market',
    level: 'core',
    q: 'What is the difference between a market order and a limit order, and when would an algorithm use each?',
    a: 'A market order trades immediately at whatever prices are available: certain execution, uncertain price. A limit order sets a worst price: certain price, uncertain execution. Algorithms mostly post limit orders, passively, to earn the spread rather than pay it, and cross the spread (or use marketable limits) when they are behind schedule or the signal is decaying fast. A pure market order is rare because in a thin book it can walk through many levels.',
  },
  {
    topic: 'market',
    level: 'core',
    q: 'Why does the closing auction matter so much?',
    a: 'It sets the official close, which is used for fund valuations, index calculations, P&L marks and many benchmarks. Index funds and many systematic funds trade there, so it is often 10–30% of the day’s volume, more on index rebalance days. For an ops analyst it is the busiest moment: orders must be in before the cut-off, imbalance messages can signal a big move, and a missed auction can leave a position untraded until the next day.',
  },
  {
    topic: 'market',
    level: 'stretch',
    q: 'A stock trades at 50.00 bid, 50.02 ask. How many basis points is the spread, and what does it cost to buy and immediately sell 10,000 shares?',
    a: 'Two cents on a mid of 50.01 is 0.02/50.01 ≈ 4bp. Buying at 50.02 and selling at 50.00 loses $0.02 × 10,000 = $200, plus fees, assuming 10,000 shares are available at the touch. If not, you walk the book and the cost rises.',
  },
  // ── Statements ──
  {
    topic: 'statements',
    level: 'core',
    q: 'A company beats EPS consensus by 10% but the stock falls 5%. How can that happen?',
    a: 'Several reasons. The market reacts to expectations, and the “whisper” number may have been higher than published consensus. The beat may be low quality: a one-off gain, a lower tax rate or buybacks rather than revenue. Revenue or margins may have missed. Most often, guidance for the next quarters was cut, which matters more than the past quarter. And if the stock had run up before the results, positioning can turn good news into selling.',
  },
  {
    topic: 'statements',
    level: 'core',
    q: 'How do the three financial statements connect?',
    a: 'Net income from the income statement flows into retained earnings on the balance sheet and is the starting line of the cash flow statement. The cash flow statement adjusts it for non-cash items like depreciation and for changes in working capital, then adds investing and financing flows. The net change in cash is the change in the cash line on the balance sheet. Depreciation links the capex on the cash flow statement to fixed assets on the balance sheet.',
  },
  {
    topic: 'statements',
    level: 'stretch',
    q: 'How would you turn a stream of news headlines into a trading signal, and what can go wrong?',
    a: 'Map each item to the right stocks (entity recognition, identifiers), score it with a language model for sentiment and relevance, decide whether it is new or a repeat, and aggregate scores per stock over a window with decay. The signal then predicts the next hours’ or days’ returns. What goes wrong: wrong entity mapping (two companies with similar names), timestamps in the wrong time zone causing look-ahead, duplicated stories counted twice, and the model misreading context such as a denial of a rumour.',
  },
  // ── Stat arb ──
  {
    topic: 'statarb',
    level: 'core',
    q: 'Explain statistical arbitrage to someone who is not in finance.',
    a: 'Two similar companies, say two Nordic banks, usually move together. Sometimes one runs ahead of the other for no lasting reason. Stat arb buys the one that fell behind and shorts the one that ran ahead, betting that the gap closes. Each bet is small and wins only slightly more than half the time, so you make thousands of them across many stocks, with the market’s ups and downs hedged out. It is a numbers game, not a prediction about any single company.',
  },
  {
    topic: 'statarb',
    level: 'core',
    q: 'What is the biggest risk to a mean-reversion strategy?',
    a: 'That the gap does not close because something real changed: a takeover bid, a profit warning, a regulatory ruling. The model sees a big deviation and wants to add to the losing trade. That is why stop-losses, position limits and, above all, event monitoring matter: an ops analyst who flags “this stock has a bid on it” stops the model from fighting news. Crowding is the second risk: when many funds hold the same trades, they can all unwind at once, as in August 2007.',
  },
  {
    topic: 'statarb',
    level: 'stretch',
    q: 'How do you estimate how fast a spread mean-reverts?',
    a: 'Regress the daily change in the spread on yesterday’s level: Δs_t = a + b·s_{t−1} + e. If b is negative the spread mean-reverts, and the half-life is −ln 2 / ln(1 + b), roughly ln 2 / |b| for small b. A half-life of 5 days suits a short-term strategy; 200 days is too slow to trade and too weak to trust. I would also test stationarity formally (ADF test) and check the estimate is stable over time.',
  },
  // ── Data ──
  {
    topic: 'data',
    level: 'core',
    q: 'A stock’s price in our data dropped 50% overnight. What do you do?',
    a: 'First check whether it is real. Look at the corporate actions calendar: a 2-for-1 split gives exactly −50% in unadjusted prices. Check the news and a second source (Bloomberg, the exchange). Check volume: a real crash has huge volume. If it is a split that was not applied, fix the adjustment before the signals run, otherwise the model sees a massive mean-reversion opportunity that does not exist. If it is real, check our position and whether the stock should be flagged for event risk.',
  },
  {
    topic: 'data',
    level: 'core',
    q: 'What is look-ahead bias, and how can it creep into live trading data?',
    a: 'Using information that was not available at the time. In backtests it makes strategies look far better than they are. In live data it usually comes from timestamps: a news feed stamped in UTC read as local time, an earnings number revised after publication stored over the original, or a database that only keeps the latest value. The cure is point-in-time data and checking that every input’s timestamp is before the decision time.',
  },
  {
    topic: 'data',
    level: 'stretch',
    q: 'How would you design an automated check for stale prices across 5,000 stocks?',
    a: 'For each stock, count consecutive days with an identical close, and compare with what is normal for that stock: a liquid large cap should essentially never repeat, an illiquid small cap might. So flag when the run length exceeds a threshold that depends on ADV, or when the price is unchanged but volume is reported, or when the feed’s last update time is old. Group alerts by data source, because a hundred stale stocks from one exchange usually means one feed problem, not a hundred.',
  },
  // ── Execution ──
  {
    topic: 'execution',
    level: 'core',
    q: 'What is VWAP, and why would a fund benchmark its trading to it?',
    a: 'The volume-weighted average price of all trades in the stock over a period: Σ price × quantity / Σ quantity. If you traded at VWAP you did as well as the average participant, so it is a fair benchmark for orders that are spread over the day. Its weakness is that it ignores the decision: if the price ran away all day, you can match VWAP and still pay a lot relative to the arrival price. That is why funds also measure implementation shortfall.',
  },
  {
    topic: 'execution',
    level: 'core',
    q: 'You see a strategy’s reject rate jump from 0.1% to 8% in five minutes. What do you check?',
    a: 'Read the reject reasons first; they usually say it. Common causes: a stock halted or on a volatility interruption, a price outside the exchange’s or broker’s collar after a big move, a symbol or identifier the broker does not recognise (after a symbol change), a credit or position limit hit at the broker, a short-sale restriction, or a connection or session problem. If it is one stock, pause that name; if it is all stocks at one broker, check the session and route elsewhere. Escalate quickly either way, because rejected orders mean the book drifts from its targets.',
  },
  {
    topic: 'execution',
    level: 'stretch',
    q: 'How does market impact scale with order size?',
    a: 'Roughly with the square root of the order’s share of volume: impact ≈ k × σ × √(Q/V), with σ the daily volatility and Q/V the participation. Doubling the order raises the cost per share by about 41%, not 100%. It means trading slowly reduces impact but exposes you to the price drifting away and to the signal decaying, which is the trade-off every execution algorithm makes.',
  },
  // ── Risk ──
  {
    topic: 'risk',
    level: 'core',
    q: 'A book is $120m long and $100m short. What are the gross and net exposure, and is it market neutral?',
    a: 'Gross is 220, net is +20. Whether it is market neutral depends on betas: if the longs are utilities with beta 0.6 and the shorts tech with beta 1.4, the beta-adjusted net is 0.6 × 120 − 1.4 × 100 = −68, so it is actually short the market. That is why risk limits are set on beta-adjusted net, not just on dollar net.',
  },
  {
    topic: 'risk',
    level: 'core',
    q: 'What is an unintended position and how would you find one?',
    a: 'A position the strategy did not mean to hold. Causes: an order filled twice, a cancel that did not go through, a corporate action not applied (a spin-off share appears in the account), a booking error, or a trade the broker did and we did not. Find them by comparing actual positions with the strategy’s targets in real time and with the prime broker’s positions after the close. Anything with the wrong sign or a size difference beyond tolerance is investigated and, once understood, flattened.',
  },
  {
    topic: 'risk',
    level: 'stretch',
    q: 'Intraday P&L is −$400k when the market is up 1%. The book is beta-neutral. How do you investigate?',
    a: 'Split it. With beta-neutral, market P&L should be near zero, so look at sector P&L (are we long a sector that fell?), then the biggest single-name contributors: news, earnings or M&A on one stock? Then trading P&L and costs: did we trade unusually much or at bad prices? Then check data: a wrong price or an unapplied corporate action can create a fake P&L. Usually one or two names explain most of it; I would report those with the reason within minutes.',
  },
  // ── Corporate actions ──
  {
    topic: 'corpactions',
    level: 'core',
    q: 'We are short 10,000 shares of a stock going ex a $1 dividend tomorrow. What happens?',
    a: 'The price should open about $1 lower, which is a $10,000 gain on the short. But we owe the lender of the shares the dividend: a $10,000 manufactured dividend payment. Net zero, before the price’s other moves. Ops must make sure the payment is expected, booked and that the P&L is not shown as a $10,000 trading gain. On the long side, withholding tax can make the received dividend smaller than the price drop.',
  },
  {
    topic: 'corpactions',
    level: 'core',
    q: 'A stock in our book does a 1-for-10 reverse split. What needs to change?',
    a: 'Our position quantity divides by 10 and the price multiplies by 10; value unchanged. Historical prices must be adjusted by the same factor so the model does not see a +900% return. Open orders must be cancelled or adjusted, since a limit at the old price is now nonsense. Check the broker and prime broker apply the same change on the same date, and watch for cash in lieu of fractional shares. Often a new ISIN comes with it, so identifier mappings need updating.',
  },
  {
    topic: 'corpactions',
    level: 'stretch',
    q: 'A target trades at $47.50 after a $50 cash bid. Its undisturbed price was $40. What probability of completion does the market imply?',
    a: 'Price = p × 50 + (1 − p) × 40, so 47.5 = 40 + 10p, p = 75%. The spread is $2.50, 5.3% of the price. For a statistical model, the stock no longer behaves like itself: it is pinned to the deal, and its moves depend on deal news. That is why we usually exclude announced targets from mean-reversion strategies.',
  },
  // ── Post-trade ──
  {
    topic: 'posttrade',
    level: 'core',
    q: 'What is a trade break and how do you resolve one?',
    a: 'A difference between our record of a trade and the counterparty’s. I would classify it: missing on one side, different quantity, price, side or security. Then trace it: our OMS fill messages, the broker’s execution report, the timestamps. Most breaks are timing (a late fill reported after our cut-off), a booking error, or an allocation issue. Agree the correct version with the broker, amend whichever side is wrong, and record the cause so the pattern can be fixed. Fix the largest by value and by risk first, and anything that touches the live position before the next open.',
  },
  {
    topic: 'posttrade',
    level: 'core',
    q: 'What is the settlement cycle in the US and in Europe, and why does it matter to us?',
    a: 'US equities settle T+1 since May 2024. Europe and the UK settle T+2, with the move to T+1 planned for 11 October 2027. It matters because the window to fix breaks, confirm allocations and arrange borrow for shorts is short: in the US, everything must be matched the evening of trade date. Fails cost money, through CSDR penalties in Europe and buy-ins.',
  },
  {
    topic: 'posttrade',
    level: 'stretch',
    q: 'Our position in a stock is 5,000 shares higher than the prime broker’s. Walk me through it.',
    a: 'Start from the last day both agreed, then compare the trades since then one by one. Typical causes: a trade we booked that the broker never received (or did not give up to the PB), a corporate action applied on one side but not the other, a stock loan recall or return booked differently, or a fill received after the PB’s cut-off. Once found, decide which side is wrong, fix it and check whether the strategy has been trading on the wrong position, which would mean real exposure needs adjusting today.',
  },
  // ── Event risk ──
  {
    topic: 'eventrisk',
    level: 'core',
    q: 'Which events would you flag for a stat-arb book, and why?',
    a: 'Anything that makes a stock move for reasons the model cannot see: earnings and trading updates, M&A (announced deals, rumours, bidders), regulatory decisions such as drug approvals, antitrust rulings or bank stress tests, index rebalances, large placements or lock-up expiries, short squeezes, and halts or delisting risk. The question for each is: will this stock behave like its history and its peers in the next days? If not, reduce or exclude it.',
  },
  {
    topic: 'eventrisk',
    level: 'stretch',
    q: 'Pick a sector and tell me the short-term risks to an algorithm trading it.',
    a: 'Example: European banks. Scheduled: ECB meetings, results seasons, EBA stress tests, dividend and buyback approvals. Unscheduled: M&A in a consolidating sector, sanctions or AML fines, sovereign bond stress spilling into banks, and rumour-driven moves around capital raises. They also move together on rates, so a pair of two banks can both gap on one ECB comment. For a model: avoid pairs straddling a stress-test or merger outcome, and watch exposure to the sector’s common rate factor.',
  },
  // ── Career ──
  {
    topic: 'career',
    level: 'core',
    q: 'Walk me through your CV in two minutes, with this role in mind.',
    a: 'Keep it to three beats: what you studied and the most quantitative or data-heavy piece of it (thesis, Python projects, large datasets); any experience that shows precision under routine or time pressure (a student job, operations, reporting, anything with checks and deadlines); and how you followed markets on your own. End with one sentence linking them: “so monitoring algorithms, validating data and fixing breaks is the work I am already good at and want to do in live markets.”',
  },
  {
    topic: 'career',
    level: 'stretch',
    q: 'Case: it is 15:40, the US has just opened, and one strategy’s P&L is −$400k while the others are flat. Talk me through the next ten minutes.',
    a: 'Structure first. 1) Is it real? Check the prices driving it against a second source; a bad tick or an unapplied corporate action creates fake P&L. 2) Where is it? Break it down by stock: usually one or two names explain most of it. 3) Why? News, earnings, a halt, or our own trading (an overfill, an algo chasing the price)? 4) Is the position as intended? Compare with targets. 5) Contain and tell: if it is a fault, pause the name or strategy under the procedure, and inform the trader or on-call quant with the numbers and the cause. Then document it. Saying this structure out loud is most of the answer.',
  },
  // ── Behavioural ──
  {
    topic: 'behavioural',
    level: 'core',
    q: 'Why this role, and why a systematic fund rather than a bank?',
    a: 'Make it specific: I want to work right where markets meet data and code; the role gives hands-on exposure to live trading across three continents from day one; at a systematic fund the processes are automated, so the people are there to think, catch what the systems miss and improve them, which fits how I work. Give evidence: a thesis or project with Python and large datasets, any trading or market-following habit, and a time you found an error others missed.',
  },
  {
    topic: 'behavioural',
    level: 'core',
    q: 'Tell me about a time you made a mistake. What did you do?',
    a: 'Use STAR and pick a real one with a numbers or data angle: the situation, what went wrong, how you noticed, that you flagged it immediately rather than hiding it, how you fixed it, and the check you added so it could not happen again. Operations teams value people who escalate early: a mistake reported in five minutes is cheap, one found a week later is expensive.',
  },
  {
    topic: 'behavioural',
    level: 'core',
    q: 'The role has early mornings and late evenings. How do you feel about that?',
    a: 'Be honest and concrete: you understand the rotation exists because Europe opens at 9:00 and the US closes at 22:00 Copenhagen time, and that someone must be fully alert at both ends. Say how you will manage it (sleep routine, preparing the night before) and that you see the benefit: you will see both markets’ open and close, which is where most of the operational action is.',
  },
  {
    topic: 'behavioural',
    level: 'stretch',
    q: 'You are alone on the late shift and a strategy is behaving oddly, but you are not sure. What do you do?',
    a: 'Act on the side of safety and escalate early. Gather the facts quickly (what exactly is odd, since when, how much exposure), use the agreed procedure, which may allow pausing a single strategy or name, and call the on-call person even if it might be a false alarm. The cost of waking someone is small; the cost of an algorithm trading wrongly for an hour can be large. Afterwards, write it up so the procedure gets better.',
  },
  // ── Markets ──
  {
    topic: 'markets',
    level: 'core',
    q: 'What has moved equity markets recently, and what are you watching this week?',
    a: 'Prepare this fresh: two or three themes (rates and central banks, earnings season, a sector story), with numbers: where the S&P 500, STOXX 600 and C25 are and how they moved this month. Name this week’s events: CPI, a central bank meeting, big earnings. Then link it to the job: how would those events affect a market-neutral stat-arb book? For example, a sector-wide move hurts if the book has a sector tilt.',
  },
  {
    topic: 'markets',
    level: 'stretch',
    q: 'Pick a stock you follow. What would make you nervous holding it in a systematic book tomorrow?',
    a: 'Pick a real stock and go through the calendar: results date, ex-dividend date, any pending regulatory decision or M&A rumour, index changes, short interest and borrow availability, and liquidity relative to the position. Conclude with an action: “earnings tomorrow, options imply a ±8% move, so I would flag it and suggest reducing until after”.',
  },
  // ── Python ──
  {
    topic: 'python',
    level: 'core',
    q: 'How would you reconcile two CSV files of trades in pandas?',
    a: 'Read both, normalise the keys (execution id, ticker in the same identifier, side as B/S, quantities as integers), then pd.merge on the key with how="outer" and indicator=True. Rows with _merge == "left_only" are missing at the broker, "right_only" missing internally. For "both", compare fields: qty_ours != qty_theirs, and abs(price diff) > tolerance. Output a break report sorted by value, and check the totals per ticker tie out.',
  },
  {
    topic: 'python',
    level: 'stretch',
    q: 'Your validation script takes 40 minutes on 10 years of data for 5,000 stocks. How do you speed it up?',
    a: 'Profile first to see where time goes. Usually it is Python loops over rows: replace them with vectorised pandas or NumPy operations (groupby + shift for returns, rolling for z-scores). Only load the columns and dates needed, use proper dtypes (float32, categoricals), and store data in a columnar format like Parquet. Run incrementally: the morning check only needs the latest day plus a lookback window, not ten years.',
  },
];
