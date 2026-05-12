"use client";

import { useEffect, useMemo, useState } from "react";
import type { ScoredCoin } from "@/lib/coin-scanner";

const STORAGE_KEY = "coinscreener.watchlist";

export function useWatchlist(coins: ScoredCoin[]) {
  const [watchlistIds, setWatchlistIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (!saved) {
      setLoaded(true);
      return;
    }

    try {
      const parsed = JSON.parse(saved) as string[];
      setWatchlistIds(Array.isArray(parsed) ? parsed : []);
    } catch {
      window.localStorage.removeItem(STORAGE_KEY);
    } finally {
      setLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!loaded) return;
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(watchlistIds));
  }, [loaded, watchlistIds]);

  const watchlistSet = useMemo(() => new Set(watchlistIds), [watchlistIds]);

  const watchlistCoins = useMemo(
    () => coins.filter((coin) => watchlistSet.has(coin.id)),
    [coins, watchlistSet]
  );

  const watchAlerts = useMemo(
    () =>
      watchlistCoins.filter(
        (coin) => coin.tradeDecision.action === "watch" || coin.tradeDecision.action === "paper-buy"
      ),
    [watchlistCoins]
  );

  function toggleWatch(coin: ScoredCoin) {
    setWatchlistIds((current) => {
      if (current.includes(coin.id)) {
        return current.filter((id) => id !== coin.id);
      }
      return [coin.id, ...current];
    });
  }

  function isWatched(coinId: string) {
    return watchlistSet.has(coinId);
  }

  return {
    watchlistIds: watchlistSet,
    watchlistCoins,
    watchAlerts,
    watchlistCount: watchlistIds.length,
    watchAlertCount: watchAlerts.length,
    toggleWatch,
    isWatched,
  };
}
