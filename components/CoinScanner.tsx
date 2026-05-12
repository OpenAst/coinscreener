"use client";

import { useEffect, useMemo, useState } from "react";
import type { ScoredCoin, ScanMode } from "@/lib/coin-scanner";
import { CoinDetailPanel } from "./coin-scanner/CoinDetailPanel";
import { CoinTable } from "./coin-scanner/CoinTable";
import { DecisionEnginePanel } from "./coin-scanner/DecisionEnginePanel";
import { ScannerControls } from "./coin-scanner/ScannerControls";
import type { ScanResponse } from "./coin-scanner/types";
import { usePaperTrading } from "./coin-scanner/usePaperTrading";
import { useWatchlist } from "./coin-scanner/useWatchlist";

export default function CoinScanner() {
  const [minMarketCap, setMinMarketCap] = useState(1);
  const [maxMarketCap, setMaxMarketCap] = useState(100);
  const [minVolume, setMinVolume] = useState(5);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [mode, setMode] = useState<ScanMode>("market-cap");
  const [data, setData] = useState<ScanResponse | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const { watchlistIds, watchlistCount, watchAlertCount, watchAlerts, toggleWatch, isWatched } =
    useWatchlist(data?.coins ?? []);

  const selectedCoin = useMemo(
    () => data?.coins.find((coin) => coin.id === selectedId) ?? data?.coins[0],
    [data, selectedId]
  );

  const topDecision = useMemo(
    () => data?.coins.find((coin) => coin.tradeDecision.action === "paper-buy") ?? null,
    [data]
  );

  const topWatchlistAlert = useMemo(
    () => watchAlerts.slice().sort((a, b) => b.score - a.score)[0] ?? null,
    [watchAlerts]
  );

  const {
    closePaperTrade,
    journal,
    openPaperTrade,
    openPositions,
    paperTradingPaused,
    performance,
    positions,
  } = usePaperTrading(data);

  const topDecisionAlreadyOpen = topDecision
    ? positions.some((position) => position.coinId === topDecision.id)
    : false;

  function changeMode(nextMode: ScanMode) {
    setMode(nextMode);

    if (nextMode === "solana-new") {
      setMinMarketCap(0.1);
      setMaxMarketCap(25);
      setMinVolume(5);
    } else {
      setMinMarketCap(1);
      setMaxMarketCap(100);
      setMinVolume(5);
    }
  }

  async function loadScanner() {
    setLoading(true);
    setError("");

    const params = new URLSearchParams({
      mode,
      minMarketCap: String(minMarketCap * 1_000_000),
      maxMarketCap: String(maxMarketCap * 1_000_000),
      minVolumeToMarketCap: String(minVolume / 100),
    });

    try {
      const response = await fetch(`/api/coins/scan?${params.toString()}`);
      if (!response.ok) throw new Error("Scanner request failed");

      const nextData = (await response.json()) as ScanResponse;
      setData(nextData);
      setSelectedId((current) =>
        current && nextData.coins.some((coin) => coin.id === current)
          ? current
          : nextData.coins[0]?.id ?? null
      );
    } catch (err) {
      console.error(err);
      setError("The scanner could not load market data. Try again in a minute.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void loadScanner();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!autoRefresh) return;

    const interval = window.setInterval(() => {
      void loadScanner();
    }, 60_000);

    return () => window.clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [autoRefresh, minMarketCap, maxMarketCap, minVolume, mode]);

  return (
    <section className="mx-auto grid w-full max-w-7xl gap-6 px-4 py-6 sm:px-6 lg:grid-cols-[320px_1fr] lg:px-8">
      <ScannerControls
        autoRefresh={autoRefresh}
        loading={loading}
        maxMarketCap={maxMarketCap}
        minMarketCap={minMarketCap}
        minVolume={minVolume}
        mode={mode}
        watchlistCount={watchlistCount}
        watchAlertCount={watchAlertCount}
        onAutoRefreshChange={setAutoRefresh}
        onMaxMarketCapChange={setMaxMarketCap}
        onMinMarketCapChange={setMinMarketCap}
        onMinVolumeChange={setMinVolume}
        onModeChange={changeMode}
        onRunScan={loadScanner}
      />

      <div className="min-w-0 space-y-6">
        <ScannerHeader data={data} error={error} />

        <DecisionEnginePanel
          journal={journal}
          onClosePaperTrade={closePaperTrade}
          onOpenPaperTrade={openPaperTrade}
          onSelectCoin={setSelectedId}
          openPositions={openPositions}
          paperTradingPaused={paperTradingPaused}
          performance={performance}
          topDecision={topDecision}
          topDecisionAlreadyOpen={topDecisionAlreadyOpen}
          watchlistCount={watchlistCount}
          watchAlertCount={watchAlertCount}
          topWatchlistAlert={topWatchlistAlert}
        />

        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <CoinTable
            coins={data?.coins ?? []}
            loading={loading}
            onSelectCoin={setSelectedId}
            selectedCoinId={selectedCoin?.id}
            watchedCoinIds={watchlistIds}
          />
          <CoinDetailPanel
            coin={selectedCoin}
            isPaperTradingPaused={paperTradingPaused}
            isPositionOpen={
              selectedCoin
                ? positions.some((position) => position.coinId === selectedCoin.id)
                : false
            }
            onOpenPaperTrade={(coin: ScoredCoin) => openPaperTrade(coin)}
            isWatched={selectedCoin ? isWatched(selectedCoin.id) : false}
            onToggleWatch={selectedCoin ? toggleWatch : () => {}}
          />
        </div>
      </div>
    </section>
  );
}

function ScannerHeader({ data, error }: { data: ScanResponse | null; error: string }) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-zinc-950">
            Low Cap Coin Scanner
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-zinc-600">
            A probability-style ranking board for small-account crypto research.
            The app can help you find asymmetric setups, but it cannot know which
            coin will make money.
          </p>
        </div>

        {data && (
          <div className="rounded-md bg-zinc-100 px-3 py-2 text-xs text-zinc-600">
            Source: <span className="font-semibold">{data.source}</span>
            <span className="mx-2 text-zinc-400">|</span>
            {new Date(data.updatedAt).toLocaleTimeString()}
          </div>
        )}
      </div>

      {data?.warning && (
        <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          {data.warning}
        </div>
      )}

      {error && (
        <div className="mt-4 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {error}
        </div>
      )}
    </div>
  );
}
