"use client";

import type { ScanMode } from "@/lib/coin-scanner";

type ScannerControlsProps = {
  autoRefresh: boolean;
  loading: boolean;
  maxMarketCap: number;
  minMarketCap: number;
  minVolume: number;
  mode: ScanMode;
  watchlistCount: number;
  watchAlertCount: number;
  onAutoRefreshChange: (enabled: boolean) => void;
  onMaxMarketCapChange: (value: number) => void;
  onMinMarketCapChange: (value: number) => void;
  onMinVolumeChange: (value: number) => void;
  onModeChange: (mode: ScanMode) => void;
  onRunScan: () => void;
};

function formatMarketCapMillions(value: number) {
  if (value === 0) return "$0";
  if (value < 1) return `$${Math.round(value * 1_000)}K`;
  return `$${value}M`;
}

export function ScannerControls({
  autoRefresh,
  loading,
  maxMarketCap,
  minMarketCap,
  minVolume,
  mode,
  watchlistCount,
  watchAlertCount,
  onAutoRefreshChange,
  onMaxMarketCapChange,
  onMinMarketCapChange,
  onMinVolumeChange,
  onModeChange,
  onRunScan,
}: ScannerControlsProps) {
  return (
    <aside className="h-fit rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="mb-5">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-emerald-700">
          Scanner controls
        </p>
        <h2 className="mt-2 text-xl font-semibold text-zinc-950">$10 starter filter</h2>
        <p className="mt-2 text-sm leading-6 text-zinc-600">
          Looks for low cap coins with enough activity to research, then marks
          stretched or hard-to-exit setups before you risk money.
        </p>
      </div>

      <div className="space-y-5">
        <div>
          <span className="text-sm font-medium text-zinc-800">Scan mode</span>
          <div className="mt-2 grid grid-cols-2 gap-2 rounded-md bg-zinc-100 p-1">
            <button
              type="button"
              onClick={() => onModeChange("market-cap")}
              className={`rounded px-3 py-2 text-xs font-semibold transition ${
                mode === "market-cap"
                  ? "bg-white text-zinc-950 shadow-sm"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Market cap
            </button>
            <button
              type="button"
              onClick={() => onModeChange("solana-new")}
              className={`rounded px-3 py-2 text-xs font-semibold transition ${
                mode === "solana-new"
                  ? "bg-white text-zinc-950 shadow-sm"
                  : "text-zinc-600 hover:text-zinc-950"
              }`}
            >
              Solana new
            </button>
          </div>
        </div>

        <label className="block">
          <span className="text-sm font-medium text-zinc-800">Minimum market cap</span>
          <div className="mt-2 flex items-center gap-3">
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              value={minMarketCap}
              onChange={(event) => onMinMarketCapChange(Number(event.target.value))}
              className="w-full accent-emerald-600"
            />
            <span className="w-16 text-right font-mono text-sm">
              {formatMarketCapMillions(minMarketCap)}
            </span>
          </div>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-800">Maximum market cap</span>
          <div className="mt-2 flex items-center gap-3">
            <input
              type="range"
              min="25"
              max="500"
              step="25"
              value={maxMarketCap}
              onChange={(event) => onMaxMarketCapChange(Number(event.target.value))}
              className="w-full accent-emerald-600"
            />
            <span className="w-16 text-right font-mono text-sm">
              {formatMarketCapMillions(maxMarketCap)}
            </span>
          </div>
        </label>

        <label className="block">
          <span className="text-sm font-medium text-zinc-800">Minimum volume / cap</span>
          <div className="mt-2 flex items-center gap-3">
            <input
              type="range"
              min="1"
              max="30"
              value={minVolume}
              onChange={(event) => onMinVolumeChange(Number(event.target.value))}
              className="w-full accent-emerald-600"
            />
            <span className="w-16 text-right font-mono text-sm">{minVolume}%</span>
          </div>
        </label>

        <button
          type="button"
          onClick={onRunScan}
          disabled={loading || minMarketCap >= maxMarketCap}
          className="w-full rounded-md bg-zinc-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? "Scanning..." : "Run scan"}
        </button>

        <label className="flex items-center justify-between rounded-md bg-zinc-50 px-3 py-2 text-sm text-zinc-800">
          <span>Auto-refresh every minute</span>
          <input
            type="checkbox"
            checked={autoRefresh}
            onChange={(event) => onAutoRefreshChange(event.target.checked)}
            className="h-4 w-4 accent-emerald-600"
          />
        </label>

        <div className="rounded-md border border-zinc-200 bg-white px-3 py-3 text-sm text-zinc-700">
          <div className="flex items-center justify-between gap-2">
            <span className="font-semibold text-zinc-900">Watchlist</span>
            <span className="font-mono text-xs text-zinc-500">
              {watchlistCount} coin{watchlistCount === 1 ? "" : "s"}
            </span>
          </div>
          <p className="mt-2 text-xs leading-5 text-zinc-600">
            {watchAlertCount > 0
              ? `${watchAlertCount} alert${watchAlertCount === 1 ? "" : "s"} may need review.`
              : "No active alerts. Browse the scan and add interesting setups to your watchlist."}
          </p>
        </div>
      </div>

      <div className="mt-6 rounded-md bg-amber-50 p-3 text-xs leading-5 text-amber-900">
        This finds research candidates, not guaranteed winners. With $10, one bad fee,
        spread, rug, or illiquid exit can wipe out the experiment.
      </div>

      <div className="mt-3 rounded-md bg-zinc-50 p-3 text-xs leading-5 text-zinc-700">
        A practical $10 account should usually paper trade first, then risk tiny
        test positions only after checking the contract, holders, unlocks,
        liquidity, and recent news outside this scanner.
      </div>

      <div className="mt-3 rounded-md border border-zinc-200 bg-white p-3 text-xs leading-5 text-zinc-700">
        Live trading is locked. Add exchange or wallet credentials only after paper
        results prove the rules work and strict loss limits are set.
      </div>

      <div className="mt-3 rounded-md bg-zinc-950 p-3 text-xs leading-5 text-white">
        Solana new mode supplements the market-cap scanner with fresh DexScreener
        Solana pairs. Jupiter quote checks come next.
      </div>
    </aside>
  );
}
