/**
 * Glossary of terms used in the course, desk jargon included.
 * To add a term, add an entry here — the Glossary page sorts and indexes it automatically.
 *   module:  lesson id from src/lessons.ts where the term is taught
 *   formula: optional LaTeX (rendered with KaTeX)
 *   related: other glossary terms (exact `term` names) to link to
 */
export interface GlossaryEntry {
  term: string;
  aka?: string[];
  definition: string;
  formula?: string;
  module?: string;
  related?: string[];
}

export const glossary: GlossaryEntry[] = [
  // ── Basics ──
  { term: 'Systematic trading', aka: ['quant trading', 'algorithmic trading'], definition: 'Trading in which rules and models, not individual judgement, decide what to buy and sell. People design, test and supervise the models; the models pick the trades.', module: 'basics', related: ['Signal', 'Statistical arbitrage'] },
  { term: 'Signal', aka: ['alpha'], definition: 'A number a model produces for each stock that predicts its return over some horizon, e.g. +12bp over the next day. Signals are combined into target positions.', module: 'basics', related: ['Target position', 'Systematic trading'] },
  { term: 'Target position', definition: 'The position the strategy wants to hold in each stock after combining signals, risk limits and costs. The difference between target and current position becomes an order.', module: 'basics', related: ['Signal', 'Unintended position'] },
  { term: 'Prime broker', aka: ['PB'], definition: 'The bank that holds a fund’s positions and cash, lends it shares to short and money to lever, settles its trades and reports positions back every day.', module: 'basics', related: ['Executing broker', 'Reconciliation'] },
  { term: 'Executing broker', definition: 'A broker that receives the fund’s orders and works them in the market, often with its own algorithms. Trades are then “given up” to the prime broker for settlement.', module: 'basics', related: ['Prime broker', 'Execution algorithm'] },
  { term: 'OMS', aka: ['order management system', 'EMS'], definition: 'The system that holds orders, sends them to brokers, receives fills and keeps live positions. An EMS (execution management system) focuses on routing and working orders.', module: 'execution', related: ['FIX protocol', 'Order lifecycle'] },
  { term: 'Kill switch', definition: 'A control that immediately stops a strategy from sending new orders and cancels its open ones. Every automated trading firm must have one (MiFID II RTS 6).', module: 'execution', related: ['Pre-trade risk check'] },

  // ── Market structure ──
  { term: 'Limit order book', aka: ['LOB', 'order book'], definition: 'The list of resting buy (bid) and sell (ask) limit orders on an exchange, sorted by price and then time.', module: 'market', related: ['Price–time priority', 'Spread'] },
  { term: 'Price–time priority', definition: 'The matching rule on most exchanges: the best price trades first; at the same price, the order that arrived first trades first.', module: 'market', related: ['Limit order book'] },
  { term: 'Limit order', definition: 'An order to buy at no more (or sell at no less) than a stated price. It may not fill at all.', module: 'market', related: ['Market order'] },
  { term: 'Market order', definition: 'An order to trade immediately at the best available prices. It is certain to fill (in a normal market) but not at a known price.', module: 'market', related: ['Limit order', 'Market impact'] },
  { term: 'Spread', aka: ['bid–ask spread'], definition: 'The gap between the best ask and the best bid. Crossing it is the minimum cost of trading immediately.', formula: String.raw`\text{spread (bp)} = \frac{\text{ask} - \text{bid}}{\text{mid}} \times 10^4`, module: 'market', related: ['Basis point', 'Limit order book'] },
  { term: 'Basis point', aka: ['bp', 'bip'], definition: 'One hundredth of a percent, 0.01%. Trading costs, returns and slippage are measured in bp.', module: 'market' },
  { term: 'Tick size', definition: 'The smallest price increment an order can be placed at. In Europe it depends on the price and liquidity of the stock (MiFID II tick-size regime); in the US it is one cent above $1.', module: 'market' },
  { term: 'Closing auction', aka: ['closing cross'], definition: 'A call auction at the end of the day that collects orders for a few minutes and executes them all at one price, which becomes the official close. Often 10–30% of a stock’s daily volume.', module: 'market', related: ['Uncross', 'Opening auction'] },
  { term: 'Opening auction', definition: 'The call auction that sets the first price of the day after orders build up overnight.', module: 'market', related: ['Closing auction', 'Uncross'] },
  { term: 'Uncross', definition: 'The moment an auction executes: the exchange picks the price that maximises the volume traded, then minimises the imbalance.', module: 'market', related: ['Closing auction'] },
  { term: 'Dark pool', definition: 'A trading venue that does not show its order book before trading. Used to trade size without revealing it; capped in the EU.', module: 'market', related: ['Limit order book'] },
  { term: 'Market impact', definition: 'How much your own trading moves the price against you. It grows with the size of the order relative to the market’s volume.', formula: String.raw`\text{impact} \approx k\,\sigma \sqrt{Q / V}`, module: 'execution', related: ['Participation rate', 'Slippage'] },
  { term: 'ADV', aka: ['average daily volume'], definition: 'The average number of shares traded per day, usually over the last 20 or 60 days. The yardstick for how big a position or order is.', module: 'market', related: ['Participation rate'] },

  // ── Statements ──
  { term: 'EPS', aka: ['earnings per share'], definition: 'Net income attributable to shareholders divided by the number of shares.', formula: String.raw`\text{EPS} = \frac{\text{net income}}{\text{shares}}`, module: 'statements', related: ['P/E ratio', 'Earnings surprise'] },
  { term: 'P/E ratio', definition: 'Share price divided by earnings per share: how many years of current earnings the market pays for.', module: 'statements', related: ['EPS'] },
  { term: 'EBIT', aka: ['operating profit'], definition: 'Earnings before interest and taxes: revenue minus the cost of goods and operating expenses.', module: 'statements', related: ['EPS'] },
  { term: 'Consensus', definition: 'The average of analysts’ forecasts for a number such as EPS or revenue. Markets react to results relative to consensus, not to the level.', module: 'statements', related: ['Earnings surprise'] },
  { term: 'Earnings surprise', definition: 'Reported earnings minus consensus, often scaled by the dispersion of forecasts (SUE).', formula: String.raw`\text{SUE} = \frac{\text{actual} - \text{consensus}}{\text{dispersion}}`, module: 'statements', related: ['Consensus', 'PEAD'] },
  { term: 'PEAD', aka: ['post-earnings-announcement drift'], definition: 'The tendency of a stock to keep moving in the direction of an earnings surprise for weeks after the announcement.', module: 'statements', related: ['Earnings surprise'] },
  { term: 'Guidance', definition: 'A company’s own forecast of future results. A guidance change often moves a stock more than the quarter just reported.', module: 'statements' },
  { term: 'Sentiment score', definition: 'A number a language model assigns to a news item for how positive or negative it is for a stock, used as an input to a signal.', module: 'statements', related: ['Signal'] },

  // ── Stat arb ──
  { term: 'Statistical arbitrage', aka: ['stat arb'], definition: 'Trading many small, statistically expected price corrections between related stocks, with market risk hedged out. Profitable on average, not on every trade.', module: 'statarb', related: ['Mean reversion', 'Pairs trading'] },
  { term: 'Mean reversion', definition: 'The tendency of a quantity (a spread, a residual return) to move back towards its average after a deviation.', module: 'statarb', related: ['Half-life', 'z-score'] },
  { term: 'Pairs trading', definition: 'Buying one stock and shorting a related one when the gap between them is unusually wide, betting that the gap closes.', module: 'statarb', related: ['Statistical arbitrage', 'Cointegration'] },
  { term: 'Cointegration', definition: 'Two prices are cointegrated if some combination of them is stationary (mean-reverting) even though each price wanders on its own.', module: 'statarb', related: ['Pairs trading'] },
  { term: 'z-score', definition: 'How many standard deviations a value is from its average.', formula: String.raw`z = \frac{x - \bar{x}}{s}`, module: 'statarb', related: ['Mean reversion'] },
  { term: 'Half-life', definition: 'The time it takes a deviation to shrink by half on average. Estimated from an AR(1) regression of the change in the spread on its level.', formula: String.raw`t_{1/2} = -\frac{\ln 2}{\ln(1 + b)}`, module: 'statarb', related: ['Mean reversion'] },
  { term: 'Residual return', definition: 'The part of a stock’s return not explained by the market and its sector. Stat arb usually trades residuals, not raw prices.', module: 'statarb', related: ['Beta'] },
  { term: 'Regime change', definition: 'A lasting change in how a market or a relationship behaves, which makes a model calibrated on the past wrong.', module: 'statarb', related: ['Pairs trading'] },

  // ── Data ──
  { term: 'Stale price', definition: 'A price that has not updated when it should have, e.g. the same close several days running for a liquid stock. Often a feed or mapping problem.', module: 'data', related: ['Data validation'] },
  { term: 'Data validation', definition: 'Automatic and manual checks that model inputs are complete, plausible and correctly timed before signals are computed.', module: 'data', related: ['Stale price', 'Look-ahead bias'] },
  { term: 'Look-ahead bias', definition: 'Using information in a model, or a backtest, that was not available at the time the decision was made. A common cause is a wrong timestamp.', module: 'data', related: ['Point-in-time data'] },
  { term: 'Point-in-time data', definition: 'Data stored as it was known on each date, including later revisions separately, so that a backtest sees only what was knowable.', module: 'data', related: ['Look-ahead bias'] },
  { term: 'Survivorship bias', definition: 'Testing only on stocks that exist today, which leaves out the ones that went bankrupt or were taken over and flatters results.', module: 'data' },
  { term: 'Identifier', aka: ['ISIN', 'SEDOL', 'FIGI', 'RIC'], definition: 'A code for a security. Tickers change and are reused; ISINs, SEDOLs and FIGIs are more stable. Mapping between them is a classic source of errors.', module: 'data', related: ['Symbol change'] },

  // ── Execution ──
  { term: 'Order lifecycle', definition: 'The states an order goes through: new → acknowledged → partially filled → filled, or rejected, cancelled or expired.', module: 'execution', related: ['OMS', 'FIX protocol'] },
  { term: 'FIX protocol', definition: 'The standard message format between funds, brokers and exchanges for orders, acknowledgements, fills and cancels.', module: 'execution', related: ['Order lifecycle'] },
  { term: 'Execution algorithm', aka: ['algo'], definition: 'Broker or in-house software that slices a parent order into many child orders over time, e.g. VWAP, TWAP or POV.', module: 'execution', related: ['VWAP', 'TWAP', 'POV'] },
  { term: 'VWAP', aka: ['volume-weighted average price'], definition: 'The average price of all trades in a period, weighted by size. Also an algorithm that trades in line with the market’s volume to match it.', formula: String.raw`\text{VWAP} = \frac{\sum_i p_i q_i}{\sum_i q_i}`, module: 'execution', related: ['TWAP', 'Slippage'] },
  { term: 'TWAP', aka: ['time-weighted average price'], definition: 'An algorithm that trades the same amount in each time interval.', module: 'execution', related: ['VWAP', 'POV'] },
  { term: 'POV', aka: ['percentage of volume', 'participation algo'], definition: 'An algorithm that trades a fixed share of the market’s volume, e.g. 10%, until done.', module: 'execution', related: ['Participation rate'] },
  { term: 'Participation rate', definition: 'Your traded volume as a share of the total market volume over the same period.', module: 'execution', related: ['ADV', 'Market impact'] },
  { term: 'Arrival price', definition: 'The mid price when the order was sent: the benchmark for what trading cost.', module: 'execution', related: ['Slippage', 'Implementation shortfall'] },
  { term: 'Slippage', definition: 'The difference between the price you got and a benchmark (arrival, VWAP or close), signed so that positive is a cost, in bp.', module: 'execution', related: ['Arrival price', 'VWAP'] },
  { term: 'Implementation shortfall', definition: 'The total cost of turning a decision into a position: the slippage on what was traded plus the opportunity cost of what was not.', module: 'execution', related: ['Arrival price', 'Slippage'] },
  { term: 'Fill', aka: ['execution'], definition: 'A (partial) execution of an order, reported by the broker with quantity, price, venue and time.', module: 'execution', related: ['Order lifecycle'] },
  { term: 'Reject', definition: 'An order refused by the broker or exchange, with a reason: unknown symbol, price outside limits, halted stock, credit limit, short-sale rule.', module: 'execution', related: ['Pre-trade risk check'] },
  { term: 'Pre-trade risk check', definition: 'Automatic limits every order passes before reaching the market: maximum size, price collars, position limits, restricted list.', module: 'execution', related: ['Kill switch', 'Reject'] },

  // ── Risk ──
  { term: 'Gross exposure', definition: 'The sum of long and short market values: how much capital is at work.', formula: String.raw`G = L + S`, module: 'risk', related: ['Net exposure'] },
  { term: 'Net exposure', definition: 'Long minus short market value: how much the book gains if every stock rises by 1%.', formula: String.raw`N = L - S`, module: 'risk', related: ['Gross exposure', 'Beta'] },
  { term: 'Beta', definition: 'How much a stock moves, on average, for a 1% move in the market.', module: 'risk', related: ['Beta-adjusted exposure'] },
  { term: 'Beta-adjusted exposure', definition: 'Net exposure with each position scaled by its beta: the book’s real sensitivity to the market.', formula: String.raw`N_\beta = \sum_i \beta_i \, MV_i`, module: 'risk', related: ['Beta', 'Net exposure'] },
  { term: 'Market neutral', definition: 'A book whose (beta-adjusted) net exposure is near zero, so it does not depend on the market’s direction.', module: 'risk', related: ['Beta-adjusted exposure'] },
  { term: 'VaR', aka: ['value at risk'], definition: 'A loss that should be exceeded only rarely, e.g. on 1 day in 100 (99% one-day VaR).', module: 'risk' },
  { term: 'Unintended position', definition: 'A position the strategy did not intend to hold, e.g. from a double fill, a missed corporate action or a booking error.', module: 'risk', related: ['Target position', 'Reconciliation'] },
  { term: 'Days to liquidate', definition: 'How many days it takes to exit a position trading at a set share of ADV.', formula: String.raw`\frac{|q|}{\text{participation} \times \text{ADV}}`, module: 'risk', related: ['ADV'] },
  { term: 'P&L explain', aka: ['P&L attribution'], definition: 'Splitting the day’s P&L into its sources (market, sector, stock-specific, trading, costs) to check it makes sense.', module: 'risk' },

  // ── Corporate actions ──
  { term: 'Corporate action', definition: 'An event decided by a company that changes its shares or pays out to holders: splits, dividends, mergers, spin-offs, rights issues, name and symbol changes.', module: 'corpactions', related: ['Stock split', 'Ex-date'] },
  { term: 'Stock split', definition: 'Each share becomes several (or, in a reverse split, several become one). The price adjusts so the value of a holding is unchanged.', module: 'corpactions', related: ['Adjustment factor'] },
  { term: 'Ex-date', aka: ['ex-dividend date'], definition: 'The first day a share trades without the right to the next dividend. The price drops by about the dividend at the open.', module: 'corpactions', related: ['Record date', 'Manufactured dividend'] },
  { term: 'Record date', definition: 'The date on which the company checks its register to see who receives the dividend.', module: 'corpactions', related: ['Ex-date'] },
  { term: 'Manufactured dividend', definition: 'The payment a short seller makes to the lender of the shares to replace the dividend the lender would have received.', module: 'corpactions', related: ['Ex-date'] },
  { term: 'Adjustment factor', definition: 'The number historical prices are multiplied by to remove the artificial jump of a split or dividend, so returns are correct.', module: 'corpactions', related: ['Stock split'] },
  { term: 'Merger arbitrage', aka: ['risk arbitrage'], definition: 'Buying the target of an announced takeover (and shorting the acquirer in a stock deal) to earn the spread to the offer if the deal completes.', module: 'corpactions', related: ['Deal spread'] },
  { term: 'Deal spread', definition: 'Offer value minus the target’s price. It is the market’s price for the risk that the deal fails or is delayed.', module: 'corpactions', related: ['Merger arbitrage'] },
  { term: 'Spin-off', definition: 'A company distributes shares of a subsidiary to its shareholders, creating a new listed stock.', module: 'corpactions' },
  { term: 'Symbol change', definition: 'A stock gets a new ticker, e.g. after a rename or merger. Systems keyed on tickers must be updated or the stock disappears from the model.', module: 'corpactions', related: ['Identifier'] },
  { term: 'Trading halt', definition: 'An exchange stops trading in a stock, e.g. pending news, or after a volatility-limit breach (LULD in the US, volatility interruptions in Europe).', module: 'corpactions', related: ['Reject'] },

  // ── Post-trade ──
  { term: 'Reconciliation', aka: ['recon'], definition: 'Comparing two records of the same thing, e.g. our trades vs the broker’s, our positions vs the prime broker’s, our cash vs the bank’s, and resolving every difference.', module: 'posttrade', related: ['Trade break'] },
  { term: 'Trade break', definition: 'A trade that does not match between two records: missing on one side, or different quantity, price, side or security.', module: 'posttrade', related: ['Reconciliation'] },
  { term: 'Allocation', definition: 'Splitting a block trade across the funds or accounts it was done for.', module: 'posttrade' },
  { term: 'Settlement', definition: 'The exchange of shares for cash, a set number of business days after the trade (T+1 in the US, T+2 in Europe until the EU moves to T+1).', module: 'posttrade', related: ['Settlement fail'] },
  { term: 'Settlement fail', definition: 'A trade that does not settle on the intended date because shares or cash are missing. In the EU, CSDR charges daily penalties on fails.', module: 'posttrade', related: ['Settlement', 'Buy-in'] },
  { term: 'Buy-in', definition: 'When a seller fails to deliver, the buyer may buy the shares elsewhere and charge the seller any extra cost.', module: 'posttrade', related: ['Settlement fail'] },

  // ── Event risk ──
  { term: 'Index rebalance', definition: 'A change to an index’s members or weights. Index funds must trade at the close on the effective date, which causes large, predictable volume.', module: 'eventrisk', related: ['Closing auction'] },
  { term: 'Short squeeze', definition: 'A sharp rise in a heavily shorted stock as short sellers rush to buy back, often triggered by news or a recall of borrowed shares.', module: 'eventrisk', related: ['Short interest'] },
  { term: 'Short interest', definition: 'The number of shares sold short, often shown as a share of free float or in days of volume to cover.', module: 'eventrisk', related: ['Short squeeze'] },
  { term: 'Restricted list', definition: 'Stocks the firm may not trade, e.g. because of inside information, a regulatory restriction or a decision by risk.', module: 'eventrisk', related: ['Pre-trade risk check'] },
];
