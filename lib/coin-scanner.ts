export type CoinMarket = {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank: number | null;
  fully_diluted_valuation: number | null;
  total_volume: number | null;
  price_change_percentage_24h: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  price_change_percentage_30d_in_currency?: number | null;
  circulating_supply: number | null;
  total_supply: number | null;
  max_supply: number | null;
  ath_change_percentage: number | null;
  last_updated: string | null;
  discovery?: CoinDiscovery;
};

export type CoinDiscovery = {
  source: "coingecko" | "dexscreener";
  chainId: string;
  tokenAddress: string;
  launchpad: "pump.fun" | "bonk.fun" | "unknown";
  stage: "new pair" | "graduated" | "unknown";
};

export type ScoredCoin = CoinMarket & {
  score: number;
  grade: "A" | "B" | "C" | "D";
  setup: "watch" | "research" | "avoid";
  riskLevel: "extreme" | "high" | "elevated";
  tradeDecision: TradeDecision;
  volumeToMarketCap: number;
  fdvToMarketCap: number | null;
  tenXMarketCap: number | null;
  starterPositionUsd: number;
  starterPlan: string;
  dexScreener: DexScreenerSummary | null;
  jupiterQuote: JupiterQuoteSummary | null;
  signals: {
    momentum: number;
    liquidity: number;
    size: number;
    supply: number;
    recovery: number;
    dex: number;
  };
  notes: string[];
  warnings: string[];
};

export type TradeDecision = {
  action: "paper-buy" | "watch" | "skip";
  confidence: number;
  allocationUsd: number;
  entryPrice: number | null;
  stopLossPrice: number | null;
  takeProfitPrice: number | null;
  invalidation: string;
  reasons: string[];
};

export type ScanFilters = {
  minMarketCap: number;
  maxMarketCap: number;
  minVolumeToMarketCap: number;
};

export type ScanMode = "market-cap" | "solana-new";

export type DexScreenerProfile = {
  url?: string;
  chainId?: string;
  tokenAddress?: string;
  icon?: string | null;
  header?: string | null;
  description?: string | null;
  links?: {
    type?: string;
    label?: string;
    url?: string;
  }[] | null;
};

export type DexScreenerPair = {
  chainId?: string;
  dexId?: string;
  url?: string;
  pairAddress?: string;
  baseToken?: {
    address?: string;
    name?: string;
    symbol?: string;
  };
  quoteToken?: {
    address?: string;
    name?: string;
    symbol?: string;
  };
  priceUsd?: string | null;
  txns?: {
    h24?: {
      buys?: number;
      sells?: number;
    };
  };
  volume?: {
    h24?: number;
  };
  priceChange?: {
    h24?: number;
  } | null;
  liquidity?: {
    usd?: number;
  } | null;
  fdv?: number | null;
  marketCap?: number | null;
  pairCreatedAt?: number | null;
  boosts?: {
    active?: number;
  };
  info?: {
    imageUrl?: string;
    websites?: {
      url?: string;
    }[];
    socials?: {
      platform?: string;
      handle?: string;
    }[];
  };
};

export type DexScreenerSummary = {
  url: string;
  chainId: string;
  dexId: string;
  pairAddress: string;
  tokenAddress: string;
  liquidityUsd: number;
  volume24h: number;
  txns24h: number;
  buys24h: number;
  sells24h: number;
  priceChange24h: number | null;
  pairAgeDays: number | null;
  boostsActive: number;
};

export type JupiterQuoteSummary = {
  inputMint: string;
  outputMint: string;
  inAmount: string;
  outAmount: string;
  priceImpactPct: number | null;
  routeCount: number;
  timeTaken: number | null;
  checkedAt: string;
};

const clamp = (value: number, min = 0, max = 100) =>
  Math.max(min, Math.min(max, value));

const round = (value: number, digits = 2) =>
  Number.isFinite(value) ? Number(value.toFixed(digits)) : 0;

function gradeFromScore(score: number): ScoredCoin["grade"] {
  if (score >= 78) return "A";
  if (score >= 64) return "B";
  if (score >= 48) return "C";
  return "D";
}

function setupFromRisk(score: number, warnings: string[]) {
  const hardWarnings = warnings.filter(
    (warning) =>
      warning.includes("Very high turnover") ||
      warning.includes("Already moved hard") ||
      warning.includes("High FDV") ||
      warning.includes("DEX liquidity is very low") ||
      warning.includes("No matching DexScreener") ||
      warning.includes("Jupiter")
  ).length;

  if (score >= 72 && hardWarnings <= 1) return "research";
  if (score >= 58 && hardWarnings <= 2) return "watch";
  return "avoid";
}

function starterPositionUsd(setup: ScoredCoin["setup"], riskLevel: ScoredCoin["riskLevel"]) {
  if (setup === "avoid") return 0;
  if (setup === "watch") return 1;
  return riskLevel === "extreme" ? 1 : 2;
}

function starterPlan(setup: ScoredCoin["setup"], starterPosition: number) {
  if (setup === "avoid") {
    return "Skip for a $10 account unless the risk flags improve.";
  }

  if (setup === "watch") {
    return "Watchlist first; if you buy, keep it near $1 and assume it can go to zero.";
  }

  return `Research candidate; do not risk more than about $${starterPosition} from a $10 starter account.`;
}

function tradeDecisionForCoin(
  coin: CoinMarket,
  score: number,
  setup: ScoredCoin["setup"],
  riskLevel: ScoredCoin["riskLevel"],
  starterPosition: number,
  warnings: string[]
): TradeDecision {
  const price = coin.current_price && coin.current_price > 0 ? coin.current_price : null;
  const change24h = coin.price_change_percentage_24h ?? 0;
  const change7d = coin.price_change_percentage_7d_in_currency ?? 0;
  const hardWarningCount = warnings.filter(
    (warning) =>
      warning.includes("Already moved hard") ||
      warning.includes("7 day move is stretched") ||
      warning.includes("High FDV") ||
      warning.includes("DEX liquidity is very low") ||
      warning.includes("No matching DexScreener") ||
      warning.includes("Jupiter")
  ).length;

  const canTest =
    setup === "research" &&
    price !== null &&
    score >= 72 &&
    change24h <= 35 &&
    hardWarningCount <= 1;

  const shouldWatch =
    setup !== "avoid" &&
    price !== null &&
    score >= 58 &&
    hardWarningCount <= 2 &&
    !canTest;

  const confidence = round(
    clamp(score - hardWarningCount * 8 - (riskLevel === "extreme" ? 12 : 0), 0, 95),
    1
  );

  const action: TradeDecision["action"] = canTest
    ? "paper-buy"
    : shouldWatch
      ? "watch"
      : "skip";

  const stopPercent = riskLevel === "extreme" ? 0.28 : riskLevel === "high" ? 0.22 : 0.18;
  const targetPercent = riskLevel === "extreme" ? 0.8 : riskLevel === "high" ? 0.65 : 0.5;

  const reasons = [
    `Score ${score} with ${setup} setup.`,
    `${riskLevel} risk profile.`,
  ];

  if (change7d > 0) reasons.push("7 day trend is positive.");
  if (change24h > 25) reasons.push("24h move is hot, so entry risk is higher.");
  if (hardWarningCount > 0) reasons.push(`${hardWarningCount} hard risk flag(s) detected.`);

  return {
    action,
    confidence,
    allocationUsd: action === "paper-buy" ? starterPosition : 0,
    entryPrice: price,
    stopLossPrice: price ? round(price * (1 - stopPercent), 8) : null,
    takeProfitPrice: price ? round(price * (1 + targetPercent), 8) : null,
    invalidation:
      action === "skip"
        ? "Do not enter while current risk flags remain."
        : "Exit or reassess if stop is hit, DEX liquidity collapses, or the setup gains new hard warnings.",
    reasons,
  };
}

function scoreMomentum(coin: CoinMarket) {
  const change24h = coin.price_change_percentage_24h ?? 0;
  const change7d = coin.price_change_percentage_7d_in_currency ?? 0;
  const change30d = coin.price_change_percentage_30d_in_currency ?? 0;

  const shortTrend = clamp((change24h + 12) * 2.4, 0, 45);
  const mediumTrend = clamp((change7d + 18) * 1.4, 0, 40);
  const longerTrend = clamp((change30d + 30) * 0.5, 0, 15);

  return shortTrend + mediumTrend + longerTrend;
}

function scoreLiquidity(volumeToMarketCap: number) {
  if (volumeToMarketCap < 0.02) return volumeToMarketCap * 500;
  if (volumeToMarketCap > 0.8) return 65;
  return clamp(35 + volumeToMarketCap * 95);
}

function scoreSize(marketCap: number) {
  if (marketCap < 1_000_000) return 10;
  if (marketCap < 5_000_000) return 45;
  if (marketCap < 50_000_000) return 100;
  if (marketCap < 150_000_000) return 84;
  if (marketCap < 300_000_000) return 62;
  return 35;
}

function scoreSupply(fdvToMarketCap: number | null) {
  if (fdvToMarketCap === null) return 55;
  if (fdvToMarketCap <= 1.4) return 100;
  if (fdvToMarketCap <= 2.5) return 78;
  if (fdvToMarketCap <= 5) return 42;
  return 15;
}

function scoreRecovery(athChange: number | null) {
  if (athChange === null) return 45;
  const drawdown = Math.abs(Math.min(athChange, 0));
  if (drawdown < 25) return 35;
  if (drawdown < 65) return 82;
  if (drawdown < 92) return 70;
  return 34;
}

function riskLevelForCoin(marketCap: number, volumeToMarketCap: number): ScoredCoin["riskLevel"] {
  if (marketCap < 5_000_000 || volumeToMarketCap > 0.6) return "extreme";
  if (marketCap < 25_000_000 || volumeToMarketCap < 0.05) return "high";
  return "elevated";
}

function scoreDex(summary: DexScreenerSummary | null) {
  if (!summary) return 45;

  const liquidityScore = clamp(summary.liquidityUsd / 10_000, 0, 35);
  const volumeScore = clamp(summary.volume24h / 25_000, 0, 25);
  const txnScore = clamp(summary.txns24h / 8, 0, 20);
  const buyPressure =
    summary.txns24h > 0 ? clamp((summary.buys24h / summary.txns24h) * 20, 0, 20) : 0;

  return liquidityScore + volumeScore + txnScore + buyPressure;
}

export function summarizeDexScreenerPair(pair: DexScreenerPair): DexScreenerSummary | null {
  const liquidityUsd = pair.liquidity?.usd ?? 0;
  const volume24h = pair.volume?.h24 ?? 0;
  const buys24h = pair.txns?.h24?.buys ?? 0;
  const sells24h = pair.txns?.h24?.sells ?? 0;

  if (!pair.url || !pair.chainId || !pair.dexId || !pair.pairAddress) return null;
  if (!pair.baseToken?.address) return null;
  if (liquidityUsd <= 0 && volume24h <= 0) return null;

  return {
    url: pair.url,
    chainId: pair.chainId,
    dexId: pair.dexId,
    pairAddress: pair.pairAddress,
    tokenAddress: pair.baseToken.address,
    liquidityUsd: round(liquidityUsd),
    volume24h: round(volume24h),
    txns24h: buys24h + sells24h,
    buys24h,
    sells24h,
    priceChange24h: pair.priceChange?.h24 ?? null,
    pairAgeDays: pair.pairCreatedAt
      ? round((Date.now() - pair.pairCreatedAt) / 86_400_000, 1)
      : null,
    boostsActive: pair.boosts?.active ?? 0,
  };
}

function normalizeText(value: string | undefined) {
  return (value ?? "").trim().toLowerCase();
}

export function findBestDexScreenerPair(coin: CoinMarket, pairs: DexScreenerPair[]) {
  const symbol = normalizeText(coin.symbol);
  const name = normalizeText(coin.name);

  const scoredPairs = pairs
    .map((pair) => {
      const baseSymbol = normalizeText(pair.baseToken?.symbol);
      const baseName = normalizeText(pair.baseToken?.name);
      const search = dexScreenerPairSearchText(pair);
      const exactMatch =
        baseSymbol === symbol ||
        baseName === name ||
        search.includes(symbol) ||
        search.includes(name);
      const looseMatch =
        baseSymbol.startsWith(symbol) ||
        baseName.startsWith(name) ||
        baseSymbol.includes(symbol) ||
        baseName.includes(name);
      return {
        pair,
        baseSymbol,
        baseName,
        search,
        exactMatch,
        looseMatch,
        liquidity: pair.liquidity?.usd ?? 0,
      };
    })
    .filter((entry) => entry.liquidity > 0)
    .sort((a, b) => b.liquidity - a.liquidity);

  const exact = scoredPairs.filter((entry) => entry.exactMatch);
  if (exact.length > 0) {
    return exact[0].pair;
  }

  const loose = scoredPairs.filter((entry) => entry.looseMatch);
  if (loose.length > 0) {
    return loose[0].pair;
  }

  return scoredPairs[0]?.pair ?? null;
}

function dexScreenerPairSearchText(pair: DexScreenerPair) {
  const websites = pair.info?.websites?.map((website) => website.url ?? "") ?? [];
  const socials =
    pair.info?.socials?.map((social) => `${social.platform ?? ""} ${social.handle ?? ""}`) ?? [];

  return [
    pair.dexId,
    pair.url,
    pair.baseToken?.name,
    pair.baseToken?.symbol,
    ...websites,
    ...socials,
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

function inferLaunchpad(pair: DexScreenerPair): CoinDiscovery["launchpad"] {
  const text = dexScreenerPairSearchText(pair);

  if (text.includes("pump.fun") || text.includes("pumpfun") || text.includes("pump-amm")) {
    return "pump.fun";
  }

  if (text.includes("bonk.fun") || text.includes("bonkfun") || text.includes("letsbonk")) {
    return "bonk.fun";
  }

  return "unknown";
}

function inferStage(pair: DexScreenerPair): CoinDiscovery["stage"] {
  const dexId = pair.dexId?.toLowerCase() ?? "";
  const launchpad = inferLaunchpad(pair);

  if (!dexId) return "unknown";
  if (dexId.includes("pump")) return "new pair";
  if (launchpad !== "unknown") return "graduated";
  return "graduated";
}

export function coinMarketFromDexScreenerPair(pair: DexScreenerPair): CoinMarket | null {
  const baseToken = pair.baseToken;
  const tokenAddress = baseToken?.address;
  const price = pair.priceUsd ? Number(pair.priceUsd) : null;
  const fallbackMarketCap =
    pair.liquidity?.usd && pair.liquidity.usd > 0 ? pair.liquidity.usd * 12 : null;
  const marketCap = pair.marketCap ?? pair.fdv ?? fallbackMarketCap;
  const volume24h = pair.volume?.h24 ?? 0;

  if (!tokenAddress || !baseToken?.symbol || !baseToken.name) return null;
  if (!price || !marketCap) return null;

  return {
    id: `solana:${tokenAddress}`,
    symbol: baseToken.symbol,
    name: baseToken.name,
    image: pair.info?.imageUrl ?? "",
    current_price: price,
    market_cap: marketCap,
    market_cap_rank: null,
    fully_diluted_valuation: pair.fdv ?? marketCap,
    total_volume: volume24h,
    price_change_percentage_24h: pair.priceChange?.h24 ?? null,
    price_change_percentage_7d_in_currency: null,
    price_change_percentage_30d_in_currency: null,
    circulating_supply: null,
    total_supply: null,
    max_supply: null,
    ath_change_percentage: null,
    last_updated: new Date().toISOString(),
    discovery: {
      source: "dexscreener",
      chainId: pair.chainId ?? "solana",
      tokenAddress,
      launchpad: inferLaunchpad(pair),
      stage: inferStage(pair),
    },
  };
}

export function scoreCoin(coin: CoinMarket): ScoredCoin | null {
  const marketCap = coin.market_cap ?? 0;
  const volume = coin.total_volume ?? 0;

  if (marketCap <= 0 || volume <= 0) return null;

  const volumeToMarketCap = volume / marketCap;
  const fdvToMarketCap =
    coin.fully_diluted_valuation && coin.fully_diluted_valuation > 0
      ? coin.fully_diluted_valuation / marketCap
      : null;

  const signals = {
    momentum: round(scoreMomentum(coin)),
    liquidity: round(scoreLiquidity(volumeToMarketCap)),
    size: round(scoreSize(marketCap)),
    supply: round(scoreSupply(fdvToMarketCap)),
    recovery: round(scoreRecovery(coin.ath_change_percentage)),
    dex: 45,
  };

  const score = round(
    signals.momentum * 0.32 +
      signals.liquidity * 0.24 +
      signals.size * 0.2 +
      signals.supply * 0.14 +
      signals.recovery * 0.1,
    1
  );

  const warnings: string[] = [];
  const notes: string[] = [];

  if (volumeToMarketCap < 0.04) warnings.push("Thin volume: exits may be hard.");
  if (volumeToMarketCap > 0.6) warnings.push("Very high turnover: possible pump conditions.");
  if ((coin.price_change_percentage_24h ?? 0) > 40) warnings.push("Already moved hard in 24h.");
  if ((coin.price_change_percentage_7d_in_currency ?? 0) > 120) {
    warnings.push("7 day move is stretched; late entries can get punished.");
  }
  if (fdvToMarketCap && fdvToMarketCap > 4) warnings.push("High FDV versus circulating market cap.");
  if (marketCap < 5_000_000) warnings.push("Micro cap: extreme volatility and manipulation risk.");

  if ((coin.price_change_percentage_7d_in_currency ?? 0) > 0) {
    notes.push("7 day momentum is positive.");
  }
  if (volumeToMarketCap >= 0.08 && volumeToMarketCap <= 0.45) {
    notes.push("Volume is active without looking completely overheated.");
  }
  if (fdvToMarketCap !== null && fdvToMarketCap <= 2.5) {
    notes.push("FDV is not wildly above current market cap.");
  }
  if (marketCap <= 50_000_000 && volumeToMarketCap >= 0.05) {
    notes.push("Small enough for asymmetric upside while still showing activity.");
  }

  const riskLevel = riskLevelForCoin(marketCap, volumeToMarketCap);
  const setup = setupFromRisk(score, warnings);
  const starterPosition = starterPositionUsd(setup, riskLevel);

  return {
    ...coin,
    score,
    grade: gradeFromScore(score),
    setup,
    riskLevel,
    tradeDecision: tradeDecisionForCoin(
      coin,
      score,
      setup,
      riskLevel,
      starterPosition,
      warnings
    ),
    volumeToMarketCap: round(volumeToMarketCap, 4),
    fdvToMarketCap: fdvToMarketCap === null ? null : round(fdvToMarketCap, 2),
    tenXMarketCap: marketCap * 10,
    starterPositionUsd: starterPosition,
    starterPlan: starterPlan(setup, starterPosition),
    dexScreener: null,
    jupiterQuote: null,
    signals,
    notes,
    warnings,
  };
}

export function addDexScreenerToCoin(
  coin: ScoredCoin,
  dexScreener: DexScreenerSummary | null
): ScoredCoin {
  const dexScore = round(scoreDex(dexScreener));
  const signals = {
    ...coin.signals,
    dex: dexScore,
  };
  const score = round(
    signals.momentum * 0.27 +
      signals.liquidity * 0.2 +
      signals.size * 0.17 +
      signals.supply * 0.12 +
      signals.recovery * 0.09 +
      signals.dex * 0.15,
    1
  );
  const notes = [...coin.notes];
  const warnings = [...coin.warnings];

  if (dexScreener) {
    if (dexScreener.liquidityUsd >= 100_000) {
      notes.push("DexScreener shows meaningful pool liquidity.");
    }
    if (dexScreener.txns24h >= 100) {
      notes.push("DexScreener shows active 24h trading.");
    }
    if (dexScreener.boostsActive > 0) {
      warnings.push("DexScreener boosts are active, so attention may be paid promotion.");
    }
    if (dexScreener.liquidityUsd < 25_000) {
      warnings.push("DEX liquidity is very low.");
    }
    if (dexScreener.txns24h < 25) {
      warnings.push("DEX trading activity is low.");
    }
  } else {
    warnings.push("No matching DexScreener pair found for this symbol.");
  }

  const riskLevel = riskLevelForCoin(coin.market_cap ?? 0, coin.volumeToMarketCap);
  const setup = setupFromRisk(score, warnings);
  const starterPosition = starterPositionUsd(setup, riskLevel);

  return {
    ...coin,
    dexScreener,
    signals,
    score,
    grade: gradeFromScore(score),
    setup,
    riskLevel,
    tradeDecision: tradeDecisionForCoin(
      coin,
      score,
      setup,
      riskLevel,
      starterPosition,
      warnings
    ),
    starterPositionUsd: starterPosition,
    starterPlan: starterPlan(setup, starterPosition),
    jupiterQuote: coin.jupiterQuote ?? null,
    notes,
    warnings,
  };
}

export function filterAndRankCoins(coins: CoinMarket[], filters: ScanFilters) {
  return coins
    .map(scoreCoin)
    .filter((coin): coin is ScoredCoin => Boolean(coin))
    .filter(
      (coin) =>
        (coin.market_cap ?? 0) >= filters.minMarketCap &&
        (coin.market_cap ?? 0) <= filters.maxMarketCap &&
        coin.volumeToMarketCap >= filters.minVolumeToMarketCap
    )
    .sort((a, b) => b.score - a.score)
    .slice(0, 40);
}
