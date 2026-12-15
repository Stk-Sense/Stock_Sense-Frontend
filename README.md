# StockSense Frontend

The StockSense web dashboard: browse market data, manage syncs, write rule-based strategies, run backtests and read their reports.

Built with React 19, TypeScript, Vite, TanStack Query, React Router and TradingView Lightweight Charts.

## Pages

| Route | Page | What it does |
|---|---|---|
| `/market` | Market | Candlestick and volume chart for any synced market, with summary statistics |
| `/data` | Data console | Coverage per market, and manual syncs with live status |
| `/strategies` | Strategies | JSON rule editor with templates, server validation, version history and archiving |
| `/backtests` | Backtests | Submit a run, and follow all runs as they progress |
| `/backtests/:id` | Report | Performance metrics, equity and drawdown charts, trade statistics and paged trades |

## Architecture

```mermaid
flowchart TD
    subgraph Browser
        R["React Router pages"] --> Q["TanStack Query cache"]
        R --> C["Lightweight Charts"]
        Q --> E["api/endpoints.ts"]
        E --> H["api/client.ts"]
    end
    H -- "same-origin /api/*" --> G["Gateway, or the Vite proxy in development"]
    G --> M["Market Data Service"]
    G --> S["Strategy Service"]
    G --> B["Backtest Service"]
```

```
src/
├── api/
│   ├── client.ts       fetch wrapper; turns every failure into an ApiError
│   ├── endpoints.ts    one typed function per backend endpoint
│   └── types.ts        response and request types
├── components/
│   ├── Layout.tsx      app shell and navigation
│   ├── charts.tsx      Lightweight Charts wrappers
│   └── ui.tsx          panels, stats, badges, form fields, error and empty states
├── lib/
│   ├── format.ts       numbers, percentages and UTC dates
│   ├── market.ts       timeframe maths and candle summaries
│   └── templates.ts    starter strategies
└── pages/              one component per route
```

## System design decisions

**Server state lives in TanStack Query.** There is no global store. Pages share cached responses through query keys, and mutations invalidate what they change.

**Polling stops by itself.** Runs and syncs poll only while they are active. The interval is derived from the last response, so finished work creates no traffic.

**One origin.** The app only calls relative `/api/*` paths. The gateway routes them in production and the Vite proxy does in development, so there is no environment-specific code and no CORS.

**One error path.** `api/client.ts` normalizes the standard error envelope, FastAPI's default validation errors, non-JSON gateway errors and network failures into `ApiError`. `ErrorBox` shows the message, field issues and a trace ID that can be looked up in the service logs.

**The admin key is never stored.** It stays in component state, so it is gone on reload. It is never written to browser storage or built into the bundle.

**Times are always UTC**, matching candle alignment, and date inputs are parsed as UTC midnight. Browser timezone cannot shift a backtest's range.

**Undefined metrics are shown honestly.** A ratio that can't be computed shows `—`, and a profit factor with no losing trades shows `∞`.

## Development

Requires Node.js 20 (20.19 or newer avoids an engine warning from one lint dependency).

```bash
npm install
npm run dev        # http://localhost:5173
```

The dev server proxies to services on `localhost:8001`, `8002` and `8003`, which is where the Docker stack publishes them. Override with `MARKET_API`, `STRATEGY_API` or `BACKTEST_API`.

```bash
npm test           # Vitest and Testing Library
npm run lint       # ESLint
npm run typecheck  # tsc
npm run build      # type check and production bundle in dist/
```

## Production image

`Dockerfile` builds the bundle and serves it from unprivileged nginx on port 8080, with SPA fallback and immutable caching of fingerprinted assets. API routing belongs to the gateway in [`Stock_Sense-Infra`](../Stock_Sense-Infra/README.md).

## Known limitations

- Strategies are edited as JSON. The visual rule builder and Monaco editor are Phase 7.
- Market ranges are "latest N candles" presets. There is no date picker or scroll-back loading on the chart yet.
- Backtests always use a strategy's latest version from the form, although the API can pin one.
- Trade markers aren't drawn on a price chart yet.
- Charts can't render in jsdom, so unit tests stub them. Chart rendering was checked by driving headless Chrome through the stack, and that browser flow isn't in the repository or CI yet.
- The bundle is about 518 kB (164 kB gzipped), which triggers Vite's size warning. Splitting per route would fix it.
- There is no login. That is Phase 6.
