"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { ScoredCoin } from "@/lib/coin-scanner";
import type {
  MonitoredPaperPosition,
  PaperJournalEntry,
  PaperPosition,
  ScanResponse,
} from "./types";

const DAILY_PAPER_LOSS_LIMIT_USD = 2;

export function usePaperTrading(data: ScanResponse | null) {
  const autoClosingPositionIds = useRef<Set<string>>(new Set());
  const [positions, setPositions] = useState<PaperPosition[]>([]);
  const [journal, setJournal] = useState<PaperJournalEntry[]>([]);
  const [positionsLoaded, setPositionsLoaded] = useState(false);
  const [journalLoaded, setJournalLoaded] = useState(false);

  const openPositions = useMemo<MonitoredPaperPosition[]>(
    () =>
      positions.map((position) => {
        const liveCoin = data?.coins.find((coin) => coin.id === position.coinId);
        const currentPrice = liveCoin?.current_price ?? position.entryPrice;
        const currentValue = position.units * currentPrice;
        const pnlUsd = currentValue - position.sizeUsd;
        const pnlPercent = position.sizeUsd > 0 ? pnlUsd / position.sizeUsd : 0;
        const status =
          position.stopLossPrice && currentPrice <= position.stopLossPrice
            ? "Stop hit"
            : position.takeProfitPrice && currentPrice >= position.takeProfitPrice
              ? "Target hit"
              : "Monitoring";

        return {
          ...position,
          currentPrice,
          currentValue,
          pnlUsd,
          pnlPercent,
          status,
        };
      }),
    [data, positions]
  );

  const performance = useMemo(() => {
    const closedTrades = journal.filter(
      (entry) => entry.type === "closed" && entry.pnlUsd !== undefined
    );
    const today = new Date().toISOString().slice(0, 10);
    const todaysClosedTrades = closedTrades.filter(
      (entry) => entry.createdAt.slice(0, 10) === today
    );
    const totalPnl = closedTrades.reduce((sum, entry) => sum + (entry.pnlUsd ?? 0), 0);
    const todayPnl = todaysClosedTrades.reduce((sum, entry) => sum + (entry.pnlUsd ?? 0), 0);
    const wins = closedTrades.filter((entry) => (entry.pnlUsd ?? 0) > 0).length;
    const openCapital = positions.reduce((sum, position) => sum + position.sizeUsd, 0);

    return {
      closedCount: closedTrades.length,
      totalPnl,
      todayPnl,
      winRate: closedTrades.length > 0 ? wins / closedTrades.length : 0,
      openCapital,
    };
  }, [journal, positions]);

  const paperTradingPaused = performance.todayPnl <= -DAILY_PAPER_LOSS_LIMIT_USD;

  useEffect(() => {
    const saved = window.localStorage.getItem("coinscreener.paperPositions");
    if (!saved) {
      setPositionsLoaded(true);
      return;
    }

    try {
      setPositions(JSON.parse(saved) as PaperPosition[]);
    } catch {
      window.localStorage.removeItem("coinscreener.paperPositions");
    } finally {
      setPositionsLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!positionsLoaded) return;
    window.localStorage.setItem("coinscreener.paperPositions", JSON.stringify(positions));
  }, [positions, positionsLoaded]);

  useEffect(() => {
    const saved = window.localStorage.getItem("coinscreener.paperJournal");
    if (!saved) {
      setJournalLoaded(true);
      return;
    }

    try {
      setJournal(JSON.parse(saved) as PaperJournalEntry[]);
    } catch {
      window.localStorage.removeItem("coinscreener.paperJournal");
    } finally {
      setJournalLoaded(true);
    }
  }, []);

  useEffect(() => {
    if (!journalLoaded) return;
    window.localStorage.setItem("coinscreener.paperJournal", JSON.stringify(journal));
  }, [journal, journalLoaded]);

  useEffect(() => {
    if (!positionsLoaded || !journalLoaded || journal.length > 0 || positions.length === 0) {
      return;
    }

    setJournal(
      positions.map((position) => ({
        id: crypto.randomUUID(),
        type: "opened",
        coinId: position.coinId,
        symbol: position.symbol,
        name: position.name,
        createdAt: position.openedAt,
        entryPrice: position.entryPrice,
        sizeUsd: position.sizeUsd,
        reason: "Recovered from saved paper monitor.",
      }))
    );
  }, [journal.length, journalLoaded, positions, positionsLoaded]);

  function closePaperTrade(positionId: string, reasonOverride?: string) {
    const position = openPositions.find((item) => item.id === positionId);
    if (!position) return;

    setJournal((current) => [
      {
        id: crypto.randomUUID(),
        type: "closed",
        coinId: position.coinId,
        symbol: position.symbol,
        name: position.name,
        createdAt: new Date().toISOString(),
        entryPrice: position.entryPrice,
        exitPrice: position.currentPrice,
        sizeUsd: position.sizeUsd,
        pnlUsd: position.pnlUsd,
        pnlPercent: position.pnlPercent,
        reason: reasonOverride ?? position.status,
      },
      ...current,
    ]);
    setPositions((current) => current.filter((position) => position.id !== positionId));
  }

  useEffect(() => {
    if (!positionsLoaded || !journalLoaded) return;

    const triggeredPositions = openPositions.filter((position) => {
      const triggered = position.status === "Stop hit" || position.status === "Target hit";
      return triggered && !autoClosingPositionIds.current.has(position.id);
    });

    triggeredPositions.forEach((position) => {
      autoClosingPositionIds.current.add(position.id);
      closePaperTrade(position.id, `Auto exit: ${position.status}`);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [journalLoaded, openPositions, positionsLoaded]);

  function openPaperTrade(coin: ScoredCoin | null | undefined) {
    if (paperTradingPaused) return;
    if (!coin || coin.tradeDecision.action !== "paper-buy") return;
    if (!coin.tradeDecision.entryPrice || coin.tradeDecision.allocationUsd <= 0) return;
    if (positions.some((position) => position.coinId === coin.id)) return;

    const entryPrice = coin.tradeDecision.entryPrice;
    const sizeUsd = coin.tradeDecision.allocationUsd;

    setPositions((current) => [
      {
        id: crypto.randomUUID(),
        coinId: coin.id,
        symbol: coin.symbol,
        name: coin.name,
        openedAt: new Date().toISOString(),
        entryPrice,
        sizeUsd,
        units: sizeUsd / entryPrice,
        stopLossPrice: coin.tradeDecision.stopLossPrice,
        takeProfitPrice: coin.tradeDecision.takeProfitPrice,
      },
      ...current,
    ]);

    setJournal((current) => [
      {
        id: crypto.randomUUID(),
        type: "opened",
        coinId: coin.id,
        symbol: coin.symbol,
        name: coin.name,
        createdAt: new Date().toISOString(),
        entryPrice,
        sizeUsd,
        reason: coin.tradeDecision.reasons.join(" "),
      },
      ...current,
    ]);
  }

  return {
    closePaperTrade,
    journal,
    openPaperTrade,
    openPositions,
    paperTradingPaused,
    performance,
    positions,
  };
}
