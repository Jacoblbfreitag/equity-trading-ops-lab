/** The course outline. Add a lesson here and it appears in the sidebar and overview. */
export interface LessonInfo {
  id: string;
  number: number;
  path: string;
  title: string;
  summary: string;
  goals: string[];
}

export const lessons: LessonInfo[] = [
  {
    id: 'basics',
    number: 0,
    path: '/basics',
    title: 'Start here: the ops seat',
    summary: 'What a systematic equity fund does, the pipeline from data to settled trade, and a day (and night) on the operations desk.',
    goals: [
      'Explain how a systematic fund turns data into trades without a human picking stocks',
      'Draw the pipeline: data → signals → orders → fills → P&L → reconciliation → settlement',
      'Say what the operations analyst is responsible for at each step',
      'Describe the early and late shifts that cover Europe and North America',
    ],
  },
  {
    id: 'market',
    number: 1,
    path: '/market',
    title: 'Equity market structure',
    summary: 'Exchanges and order books, order types, price–time priority, spreads and depth, opening and closing auctions, and trading hours across three continents.',
    goals: [
      'Read an order book and say what a market or limit order will do to it',
      'Measure spread and market impact in basis points',
      'Explain how the closing auction sets the price and why it matters to a fund',
      'Know when Asia, Europe and the US trade in Copenhagen time',
    ],
  },
  {
    id: 'statements',
    number: 2,
    path: '/statements',
    title: 'Financial statements, earnings & news',
    summary: 'The income statement, balance sheet and cash flow in one page, EPS and P/E, earnings surprises, post-earnings drift, and how models read the news.',
    goals: [
      'Walk from revenue to earnings per share',
      'Measure an earnings surprise and predict the direction of the reaction',
      'Explain post-earnings-announcement drift',
      'Describe how a machine-learning model turns a news headline into a trading signal',
    ],
  },
  {
    id: 'statarb',
    number: 3,
    path: '/statarb',
    title: 'Statistical arbitrage & mean reversion',
    summary: 'Pairs and residuals, z-scores, entry/exit/stop rules, half-life, transaction costs, and what happens when a relationship breaks.',
    goals: [
      'Explain the idea behind stat arb in two sentences',
      'Turn a spread into a z-score and a trading rule',
      'Estimate how fast a spread mean-reverts',
      'Recognise when an event breaks the model and why ops must flag it',
    ],
  },
  {
    id: 'data',
    number: 4,
    path: '/data',
    title: 'Validating model inputs',
    summary: 'The checks that run before the signals do: missing, stale and impossible prices, unexplained jumps, unadjusted splits, symbol mapping and look-ahead in news data. With the pandas to run them.',
    goals: [
      'List the data checks a morning run needs and why each one exists',
      'Tell a real price move from a data error',
      'Spot look-ahead bias in timestamped news',
      'Write the pandas for each check',
    ],
  },
  {
    id: 'execution',
    number: 5,
    path: '/execution',
    title: 'Monitoring live trading',
    summary: 'The order lifecycle, execution algorithms, market impact, slippage vs arrival and VWAP, implementation shortfall and the alerts that say something is wrong.',
    goals: [
      'Follow an order from strategy to fill, including rejects and cancels',
      'Compare VWAP, TWAP and POV schedules and their costs',
      'Measure slippage and implementation shortfall',
      'Decide which live alerts to escalate and how fast',
    ],
  },
  {
    id: 'risk',
    number: 6,
    path: '/risk',
    title: 'Intraday P&L & risk limits',
    summary: 'Gross, net and beta-adjusted exposure, sector and single-name limits, liquidity, a simple VaR, P&L explain, and catching unintended positions.',
    goals: [
      'Compute gross, net and beta-adjusted exposure of a long/short book',
      'Check a book against limits and say which breach matters most',
      'Find unintended positions and explain how they arise',
      'Explain intraday P&L in terms of market moves and stock-specific moves',
    ],
  },
  {
    id: 'corpactions',
    number: 7,
    path: '/corpactions',
    title: 'Corporate actions, symbols & halts',
    summary: 'Splits, dividends and ex-dates, back-adjusted prices, mergers and tender offers, spin-offs, symbol and identifier changes, and trading halts.',
    goals: [
      'Adjust positions and prices for a split or reverse split',
      'Explain what happens to a long and a short on a dividend ex-date',
      'Compute a merger-arbitrage spread and the implied probability of completion',
      'Handle a symbol change or a trading halt without breaking the strategy',
    ],
  },
  {
    id: 'posttrade',
    number: 8,
    path: '/posttrade',
    title: 'Breaks, reconciliation & settlement',
    summary: 'Matching executions with the broker, classifying trade breaks, position and cash reconciliation, bookings, and settlement cycles from T+1 to T+2.',
    goals: [
      'Reconcile a day of executions with a broker file and classify every break',
      'Know which breaks to fix first',
      'Compute settlement dates in the US, Europe and Japan',
      'Explain what fails and buy-ins cost',
    ],
  },
  {
    id: 'eventrisk',
    number: 9,
    path: '/eventrisk',
    title: 'Equity event risk analysis',
    summary: 'Screening a book for the short-term risks a model cannot see: earnings, M&A, regulatory decisions, index rebalances, short squeezes and thin liquidity.',
    goals: [
      'Name the event types that break statistical models',
      'Screen a portfolio for upcoming risk events and rank them',
      'Write a short risk note on a stock for the trading team',
      'Decide between doing nothing, reducing and excluding a name',
    ],
  },
  {
    id: 'career',
    number: 10,
    path: '/career',
    title: 'Getting the job',
    summary: 'What the operations analyst role involves, the case and numeracy tests, a mental-maths drill, a Python warm-up and the full question bank.',
    goals: [
      'Explain the role and why you fit it, line by line of the ad',
      'Pass a numeracy test on bp, P&L, splits and exposures under time pressure',
      'Answer the technical, markets and behavioural questions you will be asked',
      'Build a preparation plan for the weeks before the interview',
    ],
  },
];
