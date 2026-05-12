import {
  addDexScreenerToCoin,
  coinMarketFromDexScreenerPair,
  filterAndRankCoins,
  findBestDexScreenerPair,
  summarizeDexScreenerPair,
  type CoinMarket,
  type DexScreenerPair,
  type DexScreenerProfile,
  type ScoredCoin,
  type ScanFilters,
  type ScanMode,
} from "@/lib/coin-scanner";

export const dynamic = "force-dynamic";

const DEFAULT_FILTERS: ScanFilters = {
  minMarketCap: 2_000_000,
  maxMarketCap: 300_000_000,
  minVolumeToMarketCap: 0.03,
};

const SAMPLE_COINS: CoinMarket[] = [
  {
    id: "sample-orbit",
    symbol: "orb",
    name: "Orbit Sample",
    image: "",
    current_price: 0.042,
    market_cap: 18_500_000,
    market_cap_rank: 812,
    fully_diluted_valuation: 29_000_000,
    total_volume: 3_300_000,
    price_change_percentage_24h: 8.4,
    price_change_percentage_7d_in_currency: 31.2,
    price_change_percentage_30d_in_currency: 68.5,
    circulating_supply: 440_000_000,
    total_supply: 690_000_000,
    max_supply: 1_000_000_000,
    ath_change_percentage: -58,
    last_updated: new Date().toISOString(),
  },
  {
    id: "sample-rift",
    symbol: "rift",
    name: "Rift Sample",
    image: "",
    current_price: 0.11,
    market_cap: 74_000_000,
    market_cap_rank: 468,
    fully_diluted_valuation: 410_000_000,
    total_volume: 5_100_000,
    price_change_percentage_24h: 3.1,
    price_change_percentage_7d_in_currency: 14.4,
    price_change_percentage_30d_in_currency: 22.1,
    circulating_supply: 670_000_000,
    total_supply: 3_600_000_000,
    max_supply: 4_000_000_000,
    ath_change_percentage: -71,
    last_updated: new Date().toISOString(),
  },
  {
    id: "sample-nova",
    symbol: "nova",
    name: "Nova Sample",
    image: "",
    current_price: 0.006,
    market_cap: 4_200_000,
    market_cap_rank: 1540,
    fully_diluted_valuation: 4_900_000,
    total_volume: 120_000,
    price_change_percentage_24h: -2.2,
    price_change_percentage_7d_in_currency: 9.8,
    price_change_percentage_30d_in_currency: 41.7,
    circulating_supply: 700_000_000,
    total_supply: 810_000_000,
    max_supply: 810_000_000,
    ath_change_percentage: -84,
    last_updated: new Date().toISOString(),
  },
];

function numberParam(url: URL, key: keyof ScanFilters, fallback: number) {
  const value = Number(url.searchParams.get(key));
  return Number.isFinite(value) && value >= 0 ? value : fallback;
}

async function fetchCoinMarkets(page: number) {
  const url = new URL("https://api.coingecko.com/api/v3/coins/markets");
  url.searchParams.set("vs_currency", "usd");
  url.searchParams.set("order", "market_cap_desc");
  url.searchParams.set("per_page", "250");
  url.searchParams.set("page", String(page));
  url.searchParams.set("sparkline", "false");
  url.searchParams.set("price_change_percentage", "24h,7d,30d");
  url.searchParams.set("locale", "en");

  const headers: Record<string, string> = {};
  if (process.env.COINGECKO_DEMO_API_KEY) {
    headers["x-cg-demo-api-key"] = process.env.COINGECKO_DEMO_API_KEY;
  }

  const response = await fetch(url, {
    headers,
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    throw new Error(`CoinGecko returned ${response.status}`);
  }

  return (await response.json()) as CoinMarket[];
}

async function fetchDexScreenerPairs(coin: ScoredCoin) {
  const url = new URL("https://api.dexscreener.com/latest/dex/search");
  url.searchParams.set("q", `${coin.symbol} ${coin.name}`);

  const response = await fetch(url, {
    next: { revalidate: 60 },
  });

  if (!response.ok) {
    throw new Error(`DexScreener returned ${response.status}`);
  }

  const data = (await response.json()) as { pairs?: DexScreenerPair[] };
  return data.pairs ?? [];
}

async function fetchJsonWithRetry<T>(input: RequestInfo | URL, init: RequestInit = {}, retries = 2, delayMs = 250): Promise<T> {
  try {
    const response = await fetch(input, init);
    if (!response.ok) {
      if (retries > 0 && response.status >= 500) {
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        return fetchJsonWithRetry(input, init, retries - 1, delayMs * 2);
      }
      throw new Error(`Fetch failed with status ${response.status}`);
    }
    return (await response.json()) as T;
  } catch (error) {
    if (retries > 0) {
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      return fetchJsonWithRetry(input, init, retries - 1, delayMs * 2);
    }
    throw error;
  }
}

async function addDexScreenerData(coins: ScoredCoin[]) {
  const topCoins = coins.slice(0, 20);
  const remainingCoins = coins.slice(20);

  const enrichedCoins = await Promise.all(
    topCoins.map(async (coin) => {
      try {
        const pairs = await fetchDexScreenerPairs(coin);
        const bestPair = findBestDexScreenerPair(coin, pairs);
        return addDexScreenerToCoin(
          coin,
          bestPair ? summarizeDexScreenerPair(bestPair) : null
        );
      } catch (error) {
        console.error(error);
        return addDexScreenerToCoin(coin, null);
      }
    })
  );

  return [...enrichedCoins, ...remainingCoins]
    .sort((a, b) => b.score - a.score)
    .slice(0, 40);
}

async function fetchLatestTokenProfiles() {
  return await fetchJsonWithRetry<DexScreenerProfile[]>(
    "https://api.dexscreener.com/token-profiles/latest/v1",
    {
      next: { revalidate: 60 },
    }
  );
}

async function fetchDexScreenerTokenPairs(tokenAddresses: string[]) {
  const pairs: DexScreenerPair[] = [];

  for (let index = 0; index < tokenAddresses.length; index += 30) {
    const batch = tokenAddresses.slice(index, index + 30);
    const url = new URL(
      `https://api.dexscreener.com/tokens/v1/solana/${batch.join(",")}`
    );

    try {
      const tokenPairs = await fetchJsonWithRetry<DexScreenerPair[]>(url, {
        next: { revalidate: 60 },
      });
      pairs.push(...tokenPairs);
    } catch (error) {
      console.error("DexScreener token batch failed:", error);
      continue;
    }
  }

  return pairs;
}

function bestPairsByToken(pairs: DexScreenerPair[]) {
  const bestPairs = new Map<string, DexScreenerPair>();

  for (const pair of pairs) {
    if (pair.chainId !== "solana" || !pair.baseToken?.address) continue;

    const address = pair.baseToken.address;
    const current = bestPairs.get(address);
    if (!current || (pair.liquidity?.usd ?? 0) > (current.liquidity?.usd ?? 0)) {
      bestPairs.set(address, pair);
    }
  }

  return [...bestPairs.values()];
}

async function scanSolanaNewPairs(filters: ScanFilters) {
  const solanaFilters: ScanFilters = {
    ...filters,
    minVolumeToMarketCap: Math.min(filters.minVolumeToMarketCap, 0.01),
  };

  let profiles: DexScreenerProfile[] = [];
  try {
    profiles = await fetchLatestTokenProfiles();
  } catch (error) {
    console.error("DexScreener profile fetch failed:", error);
    return {
      coins: [],
      diagnostics: {
        profiles: 0,
        solanaProfiles: 0,
        tokenPairs: 0,
        bestPairs: 0,
        matchedCoins: 0,
      },
      warning: "DexScreener Solana data is temporarily unavailable. Try again in a minute.",
    };
  }

  const tokenAddresses = [
    ...new Set(
      profiles
        .filter((profile) => profile.chainId === "solana" && profile.tokenAddress)
        .map((profile) => profile.tokenAddress as string)
    ),
  ].slice(0, 90);

  const tokenPairs = await fetchDexScreenerTokenPairs(tokenAddresses);
  const pairs = bestPairsByToken(tokenPairs);
  const scoredCoins = pairs
    .map((pair) => {
      const coin = coinMarketFromDexScreenerPair(pair);
      if (!coin) return null;

      const rankedCoin = filterAndRankCoins([coin], solanaFilters)[0];
      if (!rankedCoin) return null;

      return addDexScreenerToCoin(rankedCoin, summarizeDexScreenerPair(pair));
    })
    .filter((coin): coin is ScoredCoin => Boolean(coin))
    .sort((a, b) => b.score - a.score)
    .slice(0, 40);

  return {
    coins: scoredCoins,
    diagnostics: {
      profiles: profiles.length,
      solanaProfiles: tokenAddresses.length,
      tokenPairs: tokenPairs.length,
      bestPairs: pairs.length,
      matchedCoins: scoredCoins.length,
    },
  };
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const mode = (url.searchParams.get("mode") ?? "market-cap") as ScanMode;
  const filters: ScanFilters = {
    minMarketCap: numberParam(url, "minMarketCap", DEFAULT_FILTERS.minMarketCap),
    maxMarketCap: numberParam(url, "maxMarketCap", DEFAULT_FILTERS.maxMarketCap),
    minVolumeToMarketCap: numberParam(
      url,
      "minVolumeToMarketCap",
      DEFAULT_FILTERS.minVolumeToMarketCap
    ),
  };

  try {
    if (mode === "solana-new") {
      const result = await scanSolanaNewPairs(filters);

      return Response.json({
        source: "dexscreener-solana",
        mode,
        updatedAt: new Date().toISOString(),
        filters,
        diagnostics: result.diagnostics,
        coins: result.coins,
        warning: [
          result.warning,
          "Solana mode is DexScreener-only for now. Jupiter quote validation is not wired in yet.",
        ]
          .filter(Boolean)
          .join(" "),
      });
    }

    const pages = await Promise.all([2, 3, 4, 5, 6].map(fetchCoinMarkets));
    const coins = pages.flat();
    const rankedCoins = filterAndRankCoins(coins, filters);
    const enrichedCoins = await addDexScreenerData(rankedCoins);

    return Response.json({
      source: "coingecko+dexscreener",
      updatedAt: new Date().toISOString(),
      filters,
      coins: enrichedCoins,
    });
  } catch (error) {
    console.error(error);

    return Response.json(
      {
        source: "sample",
        mode,
        updatedAt: new Date().toISOString(),
        filters,
        coins: filterAndRankCoins(SAMPLE_COINS, filters),
        warning:
          "Live market data is unavailable right now, so the app is showing sample rows.",
      },
      { status: 200 }
    );
  }
}
