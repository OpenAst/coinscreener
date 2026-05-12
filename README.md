# 10x Candidate Scanner

A Next.js low cap crypto research dashboard. It screens coins by market cap,
volume, momentum, supply pressure, and recovery setup, then explains why each
coin scored well or badly.

This is research software, not financial advice. A high score is a prompt for
deeper diligence, never a buy signal by itself.

## Getting Started

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

The scanner uses CoinGecko's public market endpoint for broad market data and
DexScreener for DEX pair data. For more reliable CoinGecko API access, add a
demo key:

```bash
COINGECKO_DEMO_API_KEY=your_key_here
```

## How The Score Works

The scoring code lives in `lib/coin-scanner.ts`.

- `momentum`: 24 hour, 7 day, and 30 day price change.
- `liquidity`: daily volume divided by market cap.
- `size`: favors coins small enough for asymmetric upside, but not too tiny.
- `supply`: penalizes coins where FDV is far above circulating market cap.
- `recovery`: rewards coins that have room back to ATH, without blindly chasing
  dead charts.
- `dex`: DexScreener liquidity, 24 hour volume, 24 hour transaction count, and
  buy/sell pressure.

The API route is `app/api/coins/scan/route.ts`. It fetches CoinGecko pages,
applies filters, enriches the top candidates with DexScreener search results,
ranks them, and falls back to sample rows if live data is unavailable.

## Next Iterations

- Add historical backtesting before trusting any score.
- Add exchange/liquidity pool checks to avoid coins that cannot be exited.
- Add watchlists and alerts for score changes.
- Add token security data such as holders, contract age, mint permissions, taxes,
  and unlock schedules.
