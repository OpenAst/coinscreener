"use client";

import type { ScoredCoin } from "@/lib/coin-scanner";
import { formatMoney, formatPrice, percent } from "./format";
import type { MonitoredPaperPosition, PaperJournalEntry, PaperPerformance } from "./types";

type DecisionEnginePanelProps = {
  journal: PaperJournalEntry[];
  onClosePaperTrade: (positionId: string) => void;
  onOpenPaperTrade: (coin: ScoredCoin | null | undefined) => void;
  onSelectCoin: (coinId: string) => void;
  openPositions: MonitoredPaperPosition[];
  paperTradingPaused: boolean;
  performance: PaperPerformance;
  topDecision: ScoredCoin | null;
  topDecisionAlreadyOpen: boolean;
  watchlistCount: number;
  watchAlertCount: number;
  topWatchlistAlert: ScoredCoin | null;
};

export function DecisionEnginePanel({
  journal,
  onClosePaperTrade,
  onOpenPaperTrade,
  onSelectCoin,
  openPositions,
  paperTradingPaused,
  performance,
  topDecision,
  topDecisionAlreadyOpen,
  watchlistCount,
  watchAlertCount,
  topWatchlistAlert,
}: DecisionEnginePanelProps) {
  return (
    <div className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-zinc-950">Decision engine</h2>
          <p className="mt-1 text-sm text-zinc-600">
            The app picks the highest rule-approved candidate, opens paper
            positions, and monitors stops, targets, and live P/L.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenPaperTrade(topDecision)}
          disabled={!topDecision || topDecisionAlreadyOpen || paperTradingPaused}
          className="rounded-md bg-emerald-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-zinc-300"
        >
          Paper trade top pick
        </button>
      </div>

      <div className="mt-4 grid gap-3 lg:grid-cols-[1fr_1fr]">
        <CurrentPick topDecision={topDecision} paperTradingPaused={paperTradingPaused} />
        <PaperMonitor openPositions={openPositions} onClosePaperTrade={onClosePaperTrade} />
      </div>

      <WatchlistSummary
        watchlistCount={watchlistCount}
        watchAlertCount={watchAlertCount}
        topWatchlistAlert={topWatchlistAlert}
        onSelectCoin={onSelectCoin}
      />

      <PerformanceGrid performance={performance} />
      <JournalList journal={journal} />
    </div>
  );
}

function CurrentPick({
  paperTradingPaused,
  topDecision,
}: {
  paperTradingPaused: boolean;
  topDecision: ScoredCoin | null;
}) {
  return (
    <div className="rounded-md bg-zinc-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        Current pick
      </p>
      {topDecision ? (
        <div className="mt-2">
          <p className="font-semibold text-zinc-950">
            {topDecision.name}{" "}
            <span className="font-mono text-xs uppercase text-zinc-500">
              {topDecision.symbol}
            </span>
          </p>
          <p className="mt-1 text-sm text-zinc-600">
            {formatMoney(topDecision.tradeDecision.allocationUsd)} paper allocation,
            target {formatPrice(topDecision.tradeDecision.takeProfitPrice)}, stop{" "}
            {formatPrice(topDecision.tradeDecision.stopLossPrice)}.
          </p>
        </div>
      ) : (
        <p className="mt-2 text-sm text-zinc-600">
          No coin currently passes the paper-buy rules.
        </p>
      )}
      {paperTradingPaused && (
        <p className="mt-3 rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">
          Paper trading paused after today&apos;s loss limit was reached.
        </p>
      )}
    </div>
  );
}

function PaperMonitor({
  onClosePaperTrade,
  openPositions,
}: {
  onClosePaperTrade: (positionId: string) => void;
  openPositions: MonitoredPaperPosition[];
}) {
  return (
    <div className="rounded-md bg-zinc-50 p-3">
      <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
        Paper monitor
      </p>
      {openPositions.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-600">No open paper positions.</p>
      ) : (
        <div className="mt-2 space-y-2">
          {openPositions.map((position) => (
            <div
              key={position.id}
              className="grid grid-cols-[1fr_auto] gap-3 rounded-md bg-white p-2 text-sm"
            >
              <div>
                <p className="font-semibold text-zinc-950">
                  {position.name}{" "}
                  <span className="font-mono text-xs uppercase text-zinc-500">
                    {position.symbol}
                  </span>
                </p>
                <p
                  className={`mt-1 font-mono text-xs ${
                    position.pnlUsd >= 0 ? "text-emerald-700" : "text-red-600"
                  }`}
                >
                  {position.status}: {formatMoney(position.pnlUsd)} (
                  {percent.format(position.pnlPercent)})
                </p>
              </div>
              <button
                type="button"
                onClick={() => onClosePaperTrade(position.id)}
                className="h-8 rounded-md border border-zinc-200 px-2 text-xs font-semibold text-zinc-700 hover:bg-zinc-50"
              >
                Close
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function WatchlistSummary({
  watchlistCount,
  watchAlertCount,
  topWatchlistAlert,
  onSelectCoin,
}: {
  watchlistCount: number;
  watchAlertCount: number;
  topWatchlistAlert: ScoredCoin | null;
  onSelectCoin: (coinId: string) => void;
}) {
  return (
    <div className="mt-4 rounded-md border border-zinc-200 bg-zinc-50 p-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            Watchlist summary
          </p>
          <p className="mt-1 text-sm text-zinc-600">
            {watchlistCount} coin{watchlistCount === 1 ? "" : "s"} saved to your watchlist.
          </p>
        </div>
        <div className="rounded-full bg-white px-3 py-1 text-xs font-semibold text-zinc-700">
          {watchAlertCount} alert{watchAlertCount === 1 ? "" : "s"}
        </div>
      </div>

      {topWatchlistAlert ? (
        <div className="mt-3 rounded-md bg-white p-3 text-sm text-zinc-700">
          <p className="font-semibold text-zinc-950">
            Top watchlist alert: {topWatchlistAlert.name} ({topWatchlistAlert.symbol})
          </p>
          <p className="mt-1 text-sm text-zinc-600">
            Action: {topWatchlistAlert.tradeDecision.action}. Score {topWatchlistAlert.score}.
          </p>
          <button
            type="button"
            onClick={() => onSelectCoin(topWatchlistAlert.id)}
            className="mt-3 rounded-md bg-zinc-950 px-3 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            Review watchlist coin
          </button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-zinc-600">
          No active watchlist alerts found in the latest scan.
        </p>
      )}
    </div>
  );
}

function PerformanceGrid({ performance }: { performance: PaperPerformance }) {
  return (
    <div className="mt-3 grid gap-3 md:grid-cols-5">
      <StatCard label="Open capital" value={formatMoney(performance.openCapital)} />
      <StatCard label="Closed trades" value={String(performance.closedCount)} />
      <StatCard
        label="Paper P/L"
        value={formatMoney(performance.totalPnl)}
        tone={performance.totalPnl >= 0 ? "positive" : "negative"}
      />
      <StatCard
        label="Today P/L"
        value={formatMoney(performance.todayPnl)}
        tone={performance.todayPnl >= 0 ? "positive" : "negative"}
      />
      <StatCard
        label="Win rate"
        value={performance.closedCount > 0 ? percent.format(performance.winRate) : "n/a"}
      />
    </div>
  );
}

function StatCard({
  label,
  tone,
  value,
}: {
  label: string;
  tone?: "positive" | "negative";
  value: string;
}) {
  return (
    <div className="rounded-md border border-zinc-200 p-3">
      <p className="text-xs text-zinc-500">{label}</p>
      <p
        className={`mt-1 font-mono text-sm font-semibold ${
          tone === "positive" ? "text-emerald-700" : tone === "negative" ? "text-red-600" : ""
        }`}
      >
        {value}
      </p>
    </div>
  );
}

function JournalList({ journal }: { journal: PaperJournalEntry[] }) {
  return (
    <div className="mt-3 rounded-md border border-zinc-200 p-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-zinc-950">Journal</h3>
        <span className="font-mono text-xs text-zinc-500">{journal.length} events</span>
      </div>
      {journal.length === 0 ? (
        <p className="mt-2 text-sm text-zinc-600">
          Open and close paper trades to build evidence.
        </p>
      ) : (
        <div className="mt-3 max-h-52 space-y-2 overflow-auto pr-1">
          {journal.slice(0, 12).map((entry) => (
            <div
              key={entry.id}
              className="grid gap-1 rounded-md bg-zinc-50 p-2 text-xs text-zinc-700"
            >
              <div className="flex items-center justify-between gap-3">
                <span className="font-semibold text-zinc-950">
                  {entry.type === "opened" ? "Opened" : "Closed"}{" "}
                  {entry.symbol.toUpperCase()}
                </span>
                <span className="font-mono text-zinc-500">
                  {new Date(entry.createdAt).toLocaleTimeString()}
                </span>
              </div>
              <p>
                {entry.type === "closed" && entry.pnlUsd !== undefined
                  ? `${formatMoney(entry.pnlUsd)} (${percent.format(entry.pnlPercent ?? 0)}) - ${entry.reason}`
                  : `${formatMoney(entry.sizeUsd)} at ${formatPrice(entry.entryPrice)} - ${entry.reason}`}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
