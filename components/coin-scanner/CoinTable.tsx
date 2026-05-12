"use client";

import type { ScoredCoin } from "@/lib/coin-scanner";
import { CoinLogo } from "./CoinLogo";
import { formatMoney, formatPercent, percent } from "./format";
import { setupStyles } from "./styles";

type CoinTableProps = {
  coins: ScoredCoin[];
  loading: boolean;
  onSelectCoin: (coinId: string) => void;
  selectedCoinId?: string;
  watchedCoinIds: Set<string>;
};

export function CoinTable({
  coins,
  loading,
  onSelectCoin,
  selectedCoinId,
  watchedCoinIds,
}: CoinTableProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-zinc-200 bg-white shadow-sm">
      <div className="grid grid-cols-[1fr_82px_72px_88px_88px_88px] gap-3 border-b border-zinc-200 bg-zinc-50 px-4 py-3 text-xs font-semibold uppercase tracking-wide text-zinc-500 max-md:hidden">
        <span>Coin</span>
        <span>Setup</span>
        <span>Score</span>
        <span>Market cap</span>
        <span>Vol / cap</span>
        <span>7d</span>
      </div>

      {loading && (
        <div className="space-y-3 p-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <div key={index} className="h-16 animate-pulse rounded-md bg-zinc-100" />
          ))}
        </div>
      )}

      {!loading && coins.length === 0 && (
        <div className="p-8 text-center text-sm text-zinc-600">
          No coins matched those filters. Loosen market cap or volume settings.
        </div>
      )}

      {!loading &&
        coins.map((coin, index) => {
          const isWatched = watchedCoinIds.has(coin.id);
          return (
            <button
              type="button"
              key={`${coin.id}-${index}`}
              onClick={() => onSelectCoin(coin.id)}
              className={`grid w-full grid-cols-1 gap-3 border-b border-zinc-100 px-4 py-4 text-left transition last:border-b-0 md:grid-cols-[1fr_82px_72px_88px_88px_88px] md:items-center ${
                selectedCoinId === coin.id ? "bg-emerald-50" : "hover:bg-zinc-50"
              }`}
            >
              <span className="flex min-w-0 items-center gap-3">
                <CoinLogo coin={coin} />
                <span className="min-w-0">
                  <span className="block truncate font-semibold text-zinc-950">
                    {coin.name}
                  </span>
                  <span className="font-mono text-xs uppercase text-zinc-500">
                    {coin.symbol} {coin.market_cap_rank ? `#${coin.market_cap_rank}` : ""}
                  </span>
                  {isWatched && (
                    <span className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                      <span aria-hidden="true">★</span> Watchlist
                    </span>
                  )}
                  {coin.discovery && (
                    <span className="mt-1 inline-flex w-fit rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold capitalize text-emerald-700">
                      {coin.discovery.launchpad} / {coin.discovery.stage}
                    </span>
                  )}
                </span>
              </span>

            <span
              className={`w-fit rounded-full px-2 py-1 text-xs font-semibold capitalize ${
                setupStyles[coin.setup]
              }`}
            >
              {coin.setup}
            </span>
            <span className="font-mono text-lg font-semibold text-zinc-950">
              {coin.score}
              <span className="ml-1 text-xs text-emerald-700">{coin.grade}</span>
            </span>
            <span className="font-mono text-sm text-zinc-700">
              {formatMoney(coin.market_cap)}
            </span>
            <span className="font-mono text-sm text-zinc-700">
              {percent.format(coin.volumeToMarketCap)}
            </span>
            <span
              className={`font-mono text-sm ${
                (coin.price_change_percentage_7d_in_currency ?? 0) >= 0
                  ? "text-emerald-700"
                  : "text-red-600"
              }`}
            >
              {formatPercent(coin.price_change_percentage_7d_in_currency)}
            </span>
          </button>
        )})}
    </div>
  );
}
