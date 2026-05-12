"use client";

import type { ScoredCoin } from "@/lib/coin-scanner";
import { CoinLogo } from "./CoinLogo";
import { compactNumber, formatMoney, formatPrice } from "./format";
import { ScoreBar } from "./ScoreBar";
import { decisionStyles, setupStyles } from "./styles";

type CoinDetailPanelProps = {
  coin: ScoredCoin | undefined;
  isPaperTradingPaused: boolean;
  isPositionOpen: boolean;
  onOpenPaperTrade: (coin: ScoredCoin) => void;
  isWatched: boolean;
  onToggleWatch: (coin: ScoredCoin) => void;
};

export function CoinDetailPanel({
  coin,
  isPaperTradingPaused,
  isPositionOpen,
  onOpenPaperTrade,
  isWatched,
  onToggleWatch,
}: CoinDetailPanelProps) {
  if (!coin) {
    return (
      <aside className="h-fit rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
        <p className="text-sm text-zinc-600">Select a coin to see its signal breakdown.</p>
      </aside>
    );
  }

  return (
    <aside className="h-fit rounded-lg border border-zinc-200 bg-white p-4 shadow-sm">
      <div>
        <div className="flex items-start gap-3">
          <CoinLogo coin={coin} />
          <div>
            <h2 className="text-xl font-semibold text-zinc-950">{coin.name}</h2>
            <p className="font-mono text-xs uppercase text-zinc-500">
              {coin.symbol} at {formatMoney(coin.current_price)}
            </p>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-3">
          <span
            className={`rounded-full px-2 py-1 text-xs font-semibold ${
              isWatched ? "bg-emerald-100 text-emerald-700" : "bg-zinc-100 text-zinc-700"
            }`}
          >
            {isWatched ? "On watchlist" : "Not watched"}
          </span>
          <button
            type="button"
            onClick={() => onToggleWatch(coin)}
            className="rounded-md bg-zinc-950 px-3 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800"
          >
            {isWatched ? "Remove from watchlist" : "Add to watchlist"}
          </button>
        </div>

        <DecisionCard
          coin={coin}
          isPaperTradingPaused={isPaperTradingPaused}
          isPositionOpen={isPositionOpen}
          onOpenPaperTrade={onOpenPaperTrade}
        />
        <DiscoveryCard coin={coin} />
        <MarketSnapshot coin={coin} />
        <SignalBars coin={coin} />
        <DexScreenerCard coin={coin} />
        <NotesAndWarnings coin={coin} />
      </div>
    </aside>
  );
}

function DiscoveryCard({ coin }: { coin: ScoredCoin }) {
  if (!coin.discovery) return null;

  return (
    <div className="mt-5 rounded-md border border-emerald-100 bg-emerald-50 p-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-zinc-900">Discovery</h3>
        <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold capitalize text-emerald-800">
          {coin.discovery.launchpad}
        </span>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
        <DexMetric label="Stage" value={coin.discovery.stage} />
        <DexMetric label="Chain" value={coin.discovery.chainId} uppercase />
        <DexMetric label="Source" value={coin.discovery.source} uppercase />
        <DexMetric label="Token" value={shortAddress(coin.discovery.tokenAddress)} />
      </dl>
    </div>
  );
}

function shortAddress(address: string) {
  if (address.length <= 12) return address;
  return `${address.slice(0, 4)}...${address.slice(-4)}`;
}

function DecisionCard({
  coin,
  isPaperTradingPaused,
  isPositionOpen,
  onOpenPaperTrade,
}: {
  coin: ScoredCoin;
  isPaperTradingPaused: boolean;
  isPositionOpen: boolean;
  onOpenPaperTrade: (coin: ScoredCoin) => void;
}) {
  return (
    <div className="mt-5 rounded-md border border-zinc-200 bg-zinc-50 p-3">
      <div className="flex flex-wrap items-center gap-2">
        <span
          className={`rounded-full px-2 py-1 text-xs font-semibold capitalize ${
            setupStyles[coin.setup]
          }`}
        >
          {coin.setup}
        </span>
        <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold capitalize text-zinc-700">
          {coin.riskLevel} risk
        </span>
        <span className="rounded-full bg-white px-2 py-1 text-xs font-semibold text-zinc-700">
          ${coin.starterPositionUsd} max test
        </span>
        <span
          className={`rounded-full px-2 py-1 text-xs font-semibold ${
            decisionStyles[coin.tradeDecision.action]
          }`}
        >
          {coin.tradeDecision.action}
        </span>
      </div>
      <p className="mt-3 text-sm leading-6 text-zinc-700">{coin.starterPlan}</p>
      <div className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <TradeLevel label="Entry" value={formatPrice(coin.tradeDecision.entryPrice)} />
        <TradeLevel label="Stop" value={formatPrice(coin.tradeDecision.stopLossPrice)} />
        <TradeLevel label="Target" value={formatPrice(coin.tradeDecision.takeProfitPrice)} />
      </div>
      <button
        type="button"
        onClick={() => onOpenPaperTrade(coin)}
        disabled={coin.tradeDecision.action !== "paper-buy" || isPositionOpen || isPaperTradingPaused}
        className="mt-3 w-full rounded-md bg-zinc-950 px-3 py-2 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:bg-zinc-300"
      >
        Paper trade this decision
      </button>
    </div>
  );
}

function TradeLevel({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-white p-2">
      <p className="text-zinc-500">{label}</p>
      <p className="mt-1 font-mono font-semibold">{value}</p>
    </div>
  );
}

function MarketSnapshot({ coin }: { coin: ScoredCoin }) {
  return (
    <div className="mt-5 grid grid-cols-2 gap-3">
      <SnapshotItem label="10x market cap" value={formatMoney(coin.tenXMarketCap)} />
      <SnapshotItem label="FDV / cap" value={coin.fdvToMarketCap?.toString() ?? "n/a"} />
      <SnapshotItem label="Volume" value={formatMoney(coin.total_volume)} />
      <SnapshotItem
        label="Supply"
        value={coin.circulating_supply ? compactNumber.format(coin.circulating_supply) : "n/a"}
      />
    </div>
  );
}

function SnapshotItem({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-zinc-50 p-3">
      <p className="text-xs text-zinc-500">{label}</p>
      <p className="mt-1 font-mono text-sm font-semibold">{value}</p>
    </div>
  );
}

function SignalBars({ coin }: { coin: ScoredCoin }) {
  return (
    <div className="mt-5 space-y-3">
      <ScoreBar label="Momentum" value={coin.signals.momentum} />
      <ScoreBar label="Liquidity" value={coin.signals.liquidity} />
      <ScoreBar label="Size" value={coin.signals.size} />
      <ScoreBar label="Supply" value={coin.signals.supply} />
      <ScoreBar label="Recovery" value={coin.signals.recovery} />
      <ScoreBar label="DEX" value={coin.signals.dex} />
    </div>
  );
}

function DexScreenerCard({ coin }: { coin: ScoredCoin }) {
  if (!coin.dexScreener) return null;

  return (
    <div className="mt-5 rounded-md border border-zinc-200 p-3">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-zinc-900">DexScreener pair</h3>
        <a
          href={coin.dexScreener.url}
          target="_blank"
          rel="noreferrer"
          className="text-xs font-semibold text-emerald-700 hover:text-emerald-800"
        >
          Open
        </a>
      </div>
      <dl className="mt-3 grid grid-cols-2 gap-3 text-xs">
        <DexMetric label="Chain" value={coin.dexScreener.chainId} uppercase />
        <DexMetric label="DEX" value={coin.dexScreener.dexId} uppercase />
        <DexMetric label="Liquidity" value={formatMoney(coin.dexScreener.liquidityUsd)} />
        <DexMetric label="24h txns" value={compactNumber.format(coin.dexScreener.txns24h)} />
      </dl>
    </div>
  );
}

function DexMetric({
  label,
  uppercase,
  value,
}: {
  label: string;
  uppercase?: boolean;
  value: string;
}) {
  return (
    <div>
      <dt className="text-zinc-500">{label}</dt>
      <dd className={`mt-1 font-mono ${uppercase ? "uppercase" : ""}`}>{value}</dd>
    </div>
  );
}

function NotesAndWarnings({ coin }: { coin: ScoredCoin }) {
  return (
    <div className="mt-5 space-y-3">
      {coin.notes.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-zinc-900">Positive signals</h3>
          <ul className="mt-2 space-y-1 text-sm text-zinc-600">
            {coin.notes.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}

      {coin.warnings.length > 0 && (
        <div>
          <h3 className="text-sm font-semibold text-red-700">Risk flags</h3>
          <ul className="mt-2 space-y-1 text-sm text-red-700">
            {coin.warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
