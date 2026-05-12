import type { ScoredCoin } from "@/lib/coin-scanner";
import type { ScanMode } from "@/lib/coin-scanner";

export type ScanResponse = {
  source: "coingecko" | "coingecko+dexscreener" | "dexscreener-solana" | "sample";
  mode?: ScanMode;
  updatedAt: string;
  warning?: string;
  coins: ScoredCoin[];
  filters: {
    minMarketCap: number;
    maxMarketCap: number;
    minVolumeToMarketCap: number;
  };
};

export type PaperPosition = {
  id: string;
  coinId: string;
  symbol: string;
  name: string;
  openedAt: string;
  entryPrice: number;
  sizeUsd: number;
  units: number;
  stopLossPrice: number | null;
  takeProfitPrice: number | null;
};

export type PaperJournalEntry = {
  id: string;
  type: "opened" | "closed";
  coinId: string;
  symbol: string;
  name: string;
  createdAt: string;
  entryPrice: number;
  exitPrice?: number;
  sizeUsd: number;
  pnlUsd?: number;
  pnlPercent?: number;
  reason: string;
};

export type MonitoredPaperPosition = PaperPosition & {
  currentPrice: number;
  currentValue: number;
  pnlUsd: number;
  pnlPercent: number;
  status: "Stop hit" | "Target hit" | "Monitoring";
};

export type PaperPerformance = {
  closedCount: number;
  totalPnl: number;
  todayPnl: number;
  winRate: number;
  openCapital: number;
};
