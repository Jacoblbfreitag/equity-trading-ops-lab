# Equity Trading Ops Lab

An interactive course for anyone starting as an operations or trading analyst at a systematic equity fund, the kind of
firm where machine-learning and statistical-arbitrage models choose the trades and a team of people makes sure they trade
as intended across Europe, the US and Asia. It covers equity market structure, financial statements and news, statistical
arbitrage, and the job itself: validating model inputs, monitoring live orders, intraday P&L and risk, corporate actions,
reconciliation and settlement, and event-risk screening. It ends with a module on getting the job, including a timed
numeracy drill and a Python warm-up.
Every model is written from scratch in TypeScript, every idea comes with something you can push around, and every module
ends with the interview questions it prepares you for.

**▶ [Open the app](https://jacoblbfreitag.github.io/equity-trading-ops-lab/)**

It is a sibling project of [rates-options-lab](https://github.com/Jacoblbfreitag/rates-options-lab),
[energy-commodities-lab](https://github.com/Jacoblbfreitag/energy-commodities-lab),
[fx-broking-lab](https://github.com/Jacoblbfreitag/fx-broking-lab) and portfolio-management-lab, and uses the same lesson
format and building blocks.

## Modules

| # | Module | What you learn |
|---|--------|----------------|
| 0 | Start here: the ops seat | What a systematic fund does, the pipeline from data to settlement, brokers and prime brokers, early and late shifts |
| 1 | Equity market structure | Interactive order book with price–time priority, spreads in bp, walking the book, closing-auction uncross, trading hours |
| 2 | Financial statements, earnings & news | Revenue to EPS, P/E, earnings surprises and SUE, post-earnings drift, how news models go wrong |
| 3 | Statistical arbitrage & mean reversion | Simulated pair, rolling z-score, entry/exit/stop backtest with costs, half-life, a takeover breaking the model |
| 4 | Validating model inputs | Missing, stale, split-like and jump checks with robust σ, look-ahead in news timestamps, the pandas version |
| 5 | Monitoring live trading | Order lifecycle, VWAP/TWAP/POV simulator with square-root impact, slippage, implementation shortfall, live alerts |
| 6 | Intraday P&L & risk limits | Gross, net and beta-adjusted exposure, sector and single-name limits, VaR, P&L explain, unintended positions |
| 7 | Corporate actions, symbols & halts | Splits, dividends for longs and shorts, back-adjusted history, merger spreads and implied probability, spin-offs, halts |
| 8 | Breaks, reconciliation & settlement | Two-file trade recon with break classification, position recon, T+1/T+2 settlement dates, CSDR penalties |
| 9 | Equity event risk analysis | Event types that break models, a scored portfolio screen, implied moves, a risk-note generator |
| 10 | Getting the job | The ad decoded, the process, 90-second numeracy drill, Python warm-up, checklist, question bank, 4-week plan |

Each lesson follows the same pattern: a plain-words explanation, a worked example, formulas with a symbol table,
interactive charts or tools, "Try this" exercises, an "On the job" box, key takeaways, an interview corner and a short quiz.
Hover any underlined term for its definition, or browse the searchable glossary.

## Running locally

Requires Node.js 18+.

```bash
npm install
npm run dev      # http://localhost:5173/equity-trading-ops-lab/
npm test         # model, glossary, interview-bank and page-render tests
npm run build    # type-check + production build into dist/
```

## Project layout

```
src/
  models/        pure TypeScript, no UI; read these alongside the lessons
    market.ts        order book matching, walking the book, spreads, auction uncross, session hours
    statements.ts    income statement, P/E, surprise and SUE, earnings reaction paths
    statarb.ts       simulated pairs, rolling z-scores, z-score backtest, half-life
    validation.ts    missing/stale/split-like/jump/zero-volume checks, robust σ, look-ahead
    execution.ts     volume curve, VWAP/TWAP/POV simulator, impact, implementation shortfall, live alerts
    risk.ts          exposures, one-factor VaR, limit checks, days to liquidate, unintended positions
    corpactions.ts   splits, dividends, back-adjustment, merger spreads
    posttrade.ts     trade reconciliation, position roll-forward, settlement dates
    drill.ts         generator for the mental-arithmetic drill
    math/            seeded RNG
  data/          a fictional stock universe, the glossary and the interview question bank
  components/    charts, sliders, formulas, lesson blocks, the mental drill
  pages/         one file per module
tests/           numerical checks, glossary links, interview bank coverage, page render smoke test
```

## Deploying

Pushing to `main` runs `.github/workflows/deploy.yml`, which tests, builds and publishes to GitHub Pages.
In the repo settings set **Pages → Source** to **GitHub Actions**. The `base` in `vite.config.ts` must match the repo name
(`/equity-trading-ops-lab/`), and the "In the code" links in `src/components/Lesson.tsx` assume the same name.

## References

- L. Harris, *Trading and Exchanges: Market Microstructure for Practitioners* (2003)
- R. Kissell, *The Science of Algorithmic Trading and Portfolio Management* (2013)
- R. Almgren, C. Thum, E. Hauptmann & H. Li, "Direct estimation of equity market impact", *Risk* (2005)
- M. Avellaneda & J.-H. Lee, "Statistical arbitrage in the US equities market", *Quantitative Finance* (2010)
- E. Gatev, W. Goetzmann & K. G. Rouwenhorst, "Pairs trading: performance of a relative-value arbitrage rule", *Review of Financial Studies* (2006)
- V. Bernard & J. Thomas, "Post-earnings-announcement drift: delayed price response or risk premium?", *Journal of Accounting Research* (1989)
- A. Khandani & A. Lo, "What happened to the quants in August 2007?" (2007)
- Directive 2014/65/EU (MiFID II) and Commission Delegated Regulation (EU) 2017/589 (RTS 6); Regulation (EU) No 909/2014 (CSDR)
- W. McKinney, *Python for Data Analysis* (3rd ed., 2022)

Stocks, prices, events and simulations in this app are fictional or illustrative, not live data. Holiday calendars are
left out. Nothing here is investment, legal or compliance advice.
