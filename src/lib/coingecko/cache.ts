import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import type { CachedResponse, CoinMarket, GlobalMarketData } from "@/lib/types";
import { CoinGeckoError, fetchCoinGecko } from "./client";

export const MARKETS_TTL_MS = 5 * 60 * 1000; // 5 minutes
export const GLOBAL_TTL_MS = 15 * 60 * 1000; // 15 minutes
export const CHART_TTL_MS = 60 * 60 * 1000; // 1 hour
export const SEARCH_TTL_MS = 15 * 60 * 1000; // 15 minutes

interface RawCoinGeckoMarket {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price: number | null;
  market_cap: number | null;
  market_cap_rank: number | null;
  total_volume: number | null;
  high_24h: number | null;
  low_24h: number | null;
  price_change_24h: number | null;
  price_change_percentage_24h: number | null;
  price_change_percentage_7d_in_currency?: number | null;
  circulating_supply: number | null;
  total_supply: number | null;
  ath: number | null;
  atl: number | null;
  sparkline_in_7d?: {
    price?: number[];
  };
}

function roundSparklinePrice(n: number): number {
  if (!Number.isFinite(n)) return 0;
  if (Math.abs(n) >= 100) return Math.round(n * 100) / 100;
  if (Math.abs(n) >= 1) return Math.round(n * 10000) / 10000;
  return Number(n.toPrecision(6));
}

function toLeanCoinMarket(raw: RawCoinGeckoMarket): CoinMarket {
  const sparklinePrices = Array.isArray(raw.sparkline_in_7d?.price)
    ? raw.sparkline_in_7d.price.map(roundSparklinePrice)
    : [];

  return {
    id: raw.id,
    symbol: raw.symbol,
    name: raw.name,
    image: raw.image ?? "",
    current_price: typeof raw.current_price === "number" ? raw.current_price : 0,
    market_cap: typeof raw.market_cap === "number" ? raw.market_cap : 0,
    market_cap_rank:
      typeof raw.market_cap_rank === "number" ? raw.market_cap_rank : null,
    total_volume: typeof raw.total_volume === "number" ? raw.total_volume : 0,
    high_24h: typeof raw.high_24h === "number" ? raw.high_24h : null,
    low_24h: typeof raw.low_24h === "number" ? raw.low_24h : null,
    price_change_24h:
      typeof raw.price_change_24h === "number" ? raw.price_change_24h : null,
    price_change_percentage_24h:
      typeof raw.price_change_percentage_24h === "number"
        ? raw.price_change_percentage_24h
        : null,
    price_change_percentage_7d_in_currency:
      typeof raw.price_change_percentage_7d_in_currency === "number"
        ? raw.price_change_percentage_7d_in_currency
        : null,
    circulating_supply:
      typeof raw.circulating_supply === "number" ? raw.circulating_supply : null,
    total_supply: typeof raw.total_supply === "number" ? raw.total_supply : null,
    ath: typeof raw.ath === "number" ? raw.ath : null,
    atl: typeof raw.atl === "number" ? raw.atl : null,
    sparkline_in_7d: { price: sparklinePrices },
  };
}

interface TopMarketsCacheDoc {
  coins: CoinMarket[];
  fetchedAt: string;
}

interface ExtraMarketsCacheDoc {
  coins: Record<string, { data: CoinMarket; fetchedAt: string }>;
  updatedAt: string;
}

function isFresh(isoDate: string | undefined, ttlMs: number): boolean {
  if (!isoDate) return false;
  const ts = Date.parse(isoDate);
  if (Number.isNaN(ts)) return false;
  return Date.now() - ts < ttlMs;
}

/**
 * Fetches Top 250 coins in one /coins/markets call with sparkline=true, cached 5 minutes in Firestore.
 * Falls back to cached data with stale=true on 429 or any error.
 */
export async function getTopMarkets(): Promise<CachedResponse<CoinMarket[]>> {
  if (!isFirebaseAdminConfigured()) {
    throw new CoinGeckoError("Firebase Admin SDK is not configured.", 503);
  }

  const db = getAdminDb();
  const docRef = db.collection("cache").doc("markets_top250");
  const snap = await docRef.get();
  const cached = snap.exists ? (snap.data() as TopMarketsCacheDoc) : null;

  if (cached && Array.isArray(cached.coins) && isFresh(cached.fetchedAt, MARKETS_TTL_MS)) {
    return {
      data: cached.coins,
      lastUpdated: cached.fetchedAt,
      stale: false,
    };
  }

  try {
    const rawCoins = await fetchCoinGecko<RawCoinGeckoMarket[]>(
      "/coins/markets",
      {
        vs_currency: "usd",
        order: "market_cap_desc",
        per_page: 250,
        page: 1,
        sparkline: true,
        price_change_percentage: "24h,7d",
      },
      "coins_markets_top250"
    );

    const leanCoins = rawCoins.map(toLeanCoinMarket);
    const fetchedAt = new Date().toISOString();

    await docRef.set({
      coins: leanCoins,
      fetchedAt,
    });

    return {
      data: leanCoins,
      lastUpdated: fetchedAt,
      stale: false,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch market data from CoinGecko.";
    if (cached && Array.isArray(cached.coins) && cached.coins.length > 0) {
      return {
        data: cached.coins,
        lastUpdated: cached.fetchedAt,
        stale: true,
        error: message,
      };
    }
    throw err;
  }
}

/**
 * Resolves Top 250 coins plus any extra coin IDs (held, watchlisted, or alerted coins outside Top 250)
 * batched into at most ONE extra /coins/markets call, shared via Firestore cache (5 min TTL).
 */
export async function getMarketsWithExtras(
  extraCoinIds: string[] = []
): Promise<CachedResponse<{ top250: CoinMarket[]; extra: CoinMarket[]; byId: Record<string, CoinMarket> }>> {
  const topResult = await getTopMarkets();
  const byId: Record<string, CoinMarket> = {};
  for (const coin of topResult.data) {
    byId[coin.id] = coin;
  }

  const normalizedExtras = Array.from(
    new Set(
      extraCoinIds
        .map((id) => id.trim().toLowerCase())
        .filter((id) => /^[a-z0-9-]+$/.test(id) && !byId[id])
    )
  ).slice(0, 250);

  if (normalizedExtras.length === 0) {
    return {
      data: { top250: topResult.data, extra: [], byId },
      lastUpdated: topResult.lastUpdated,
      stale: topResult.stale,
      error: topResult.error,
    };
  }

  const db = getAdminDb();
  const extraDocRef = db.collection("cache").doc("markets_extra");
  const extraSnap = await extraDocRef.get();
  const extraCache: ExtraMarketsCacheDoc = extraSnap.exists
    ? (extraSnap.data() as ExtraMarketsCacheDoc)
    : { coins: {}, updatedAt: "" };

  const cachedMap = extraCache.coins ?? {};
  const missingOrStaleIds: string[] = [];
  const extraCoins: CoinMarket[] = [];
  let isAnyStale = topResult.stale;
  let errorMsg = topResult.error;
  let oldestTimestamp = topResult.lastUpdated;

  for (const id of normalizedExtras) {
    const entry = cachedMap[id];
    if (entry && isFresh(entry.fetchedAt, MARKETS_TTL_MS)) {
      byId[id] = entry.data;
      extraCoins.push(entry.data);
    } else {
      missingOrStaleIds.push(id);
    }
  }

  if (missingOrStaleIds.length > 0) {
    try {
      const rawExtra = await fetchCoinGecko<RawCoinGeckoMarket[]>(
        "/coins/markets",
        {
          vs_currency: "usd",
          ids: missingOrStaleIds.join(","),
          per_page: 250,
          page: 1,
          sparkline: true,
          price_change_percentage: "24h,7d",
        },
        "coins_markets_extra"
      );

      const fetchedAt = new Date().toISOString();
      const updatedMap: Record<string, { data: CoinMarket; fetchedAt: string }> = {
        ...cachedMap,
      };

      for (const raw of rawExtra) {
        const lean = toLeanCoinMarket(raw);
        updatedMap[lean.id] = { data: lean, fetchedAt };
        byId[lean.id] = lean;
        extraCoins.push(lean);
      }

      // Prune very old unused entries if map grows beyond 400 coins to stay well under 1 MiB
      const entries = Object.entries(updatedMap);
      let finalMap = updatedMap;
      if (entries.length > 400) {
        entries.sort((a, b) => Date.parse(b[1].fetchedAt) - Date.parse(a[1].fetchedAt));
        finalMap = Object.fromEntries(entries.slice(0, 400));
      }

      await extraDocRef.set({
        coins: finalMap,
        updatedAt: fetchedAt,
      });
    } catch (err) {
      isAnyStale = true;
      errorMsg =
        err instanceof Error
          ? err.message
          : "Failed to refresh extra coin prices; using cached values where available.";

      for (const id of missingOrStaleIds) {
        const fallback = cachedMap[id];
        if (fallback) {
          byId[id] = fallback.data;
          extraCoins.push(fallback.data);
          if (
            fallback.fetchedAt &&
            Date.parse(fallback.fetchedAt) < Date.parse(oldestTimestamp)
          ) {
            oldestTimestamp = fallback.fetchedAt;
          }
        }
      }
    }
  }

  return {
    data: { top250: topResult.data, extra: extraCoins, byId },
    lastUpdated: oldestTimestamp,
    stale: isAnyStale,
    error: errorMsg,
  };
}

export interface SearchCoinResult {
  id: string;
  symbol: string;
  name: string;
  image: string;
  market_cap_rank: number | null;
  current_price?: number;
}

interface RawSearchResponse {
  coins: Array<{
    id: string;
    name: string;
    symbol: string;
    market_cap_rank: number | null;
    thumb?: string;
    large?: string;
  }>;
}

/**
 * Searches coins: first against cached Top 250 (0 API calls).
 * Only hits CoinGecko /search when remote=true is explicitly requested, cached 15 minutes per query.
 */
export async function searchCoins(
  query: string,
  remote = false
): Promise<{ results: SearchCoinResult[]; source: "cache" | "coingecko"; stale?: boolean }> {
  const q = query.trim().toLowerCase();
  if (!q) {
    const top = await getTopMarkets();
    return {
      results: top.data.slice(0, 20).map((c) => ({
        id: c.id,
        symbol: c.symbol,
        name: c.name,
        image: c.image,
        market_cap_rank: c.market_cap_rank,
        current_price: c.current_price,
      })),
      source: "cache",
      stale: top.stale,
    };
  }

  const top = await getTopMarkets();
  const localMatches: SearchCoinResult[] = top.data
    .filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.symbol.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q)
    )
    .sort((a, b) => {
      // Exact symbol match first, then name prefix, then rank
      const aExact = a.symbol.toLowerCase() === q ? 0 : 1;
      const bExact = b.symbol.toLowerCase() === q ? 0 : 1;
      if (aExact !== bExact) return aExact - bExact;
      const aPrefix = a.name.toLowerCase().startsWith(q) ? 0 : 1;
      const bPrefix = b.name.toLowerCase().startsWith(q) ? 0 : 1;
      if (aPrefix !== bPrefix) return aPrefix - bPrefix;
      return (a.market_cap_rank ?? 9999) - (b.market_cap_rank ?? 9999);
    })
    .slice(0, 25)
    .map((c) => ({
      id: c.id,
      symbol: c.symbol,
      name: c.name,
      image: c.image,
      market_cap_rank: c.market_cap_rank,
      current_price: c.current_price,
    }));

  if (!remote) {
    return { results: localMatches, source: "cache", stale: top.stale };
  }

  const db = getAdminDb();
  const cacheKey = `search_${q.replace(/[^a-z0-9]/g, "_").slice(0, 48)}`;
  const searchDocRef = db.collection("cache").doc(cacheKey);
  const searchSnap = await searchDocRef.get();
  const cachedSearch = searchSnap.exists
    ? (searchSnap.data() as { results: SearchCoinResult[]; fetchedAt: string })
    : null;

  if (cachedSearch && isFresh(cachedSearch.fetchedAt, SEARCH_TTL_MS)) {
    return { results: cachedSearch.results, source: "cache" };
  }

  try {
    const raw = await fetchCoinGecko<RawSearchResponse>(
      "/search",
      { query: q },
      "coins_search"
    );

    const topPriceMap = new Map(top.data.map((c) => [c.id, c.current_price]));
    const results: SearchCoinResult[] = (raw.coins ?? []).slice(0, 25).map((c) => ({
      id: c.id,
      symbol: c.symbol,
      name: c.name,
      image: c.large || c.thumb || "",
      market_cap_rank: c.market_cap_rank ?? null,
      current_price: topPriceMap.get(c.id),
    }));

    await searchDocRef.set({
      results,
      fetchedAt: new Date().toISOString(),
    });

    return { results, source: "coingecko" };
  } catch {
    if (cachedSearch) {
      return { results: cachedSearch.results, source: "cache", stale: true };
    }
    return { results: localMatches, source: "cache", stale: true };
  }
}

interface RawGlobalResponse {
  data?: {
    total_market_cap?: Record<string, number>;
    total_volume?: Record<string, number>;
    market_cap_percentage?: Record<string, number>;
    market_cap_change_percentage_24h_usd?: number;
    active_cryptocurrencies?: number;
  };
}

interface GlobalCacheDoc {
  data: GlobalMarketData;
  fetchedAt: string;
}

/**
 * Fetches global market cap, 24h volume, and BTC/ETH dominance from CoinGecko /global,
 * cached 15 minutes in Firestore. Falls back to stale cache on errors/429.
 */
export async function getGlobalMarketData(): Promise<CachedResponse<GlobalMarketData>> {
  if (!isFirebaseAdminConfigured()) {
    throw new CoinGeckoError("Firebase Admin SDK is not configured.", 503);
  }

  const db = getAdminDb();
  const docRef = db.collection("cache").doc("global");
  const snap = await docRef.get();
  const cached = snap.exists ? (snap.data() as GlobalCacheDoc) : null;

  if (cached?.data && isFresh(cached.fetchedAt, GLOBAL_TTL_MS)) {
    return {
      data: cached.data,
      lastUpdated: cached.fetchedAt,
      stale: false,
    };
  }

  try {
    const raw = await fetchCoinGecko<RawGlobalResponse>(
      "/global",
      {},
      "global_market"
    );

    const payload = raw.data ?? {};
    const parsed: GlobalMarketData = {
      totalMarketCapUsd: Number(payload.total_market_cap?.usd ?? 0),
      totalVolume24hUsd: Number(payload.total_volume?.usd ?? 0),
      btcDominance: Number(payload.market_cap_percentage?.btc ?? 0),
      ethDominance: Number(payload.market_cap_percentage?.eth ?? 0),
      marketCapChangePercentage24h: Number(
        payload.market_cap_change_percentage_24h_usd ?? 0
      ),
      activeCryptocurrencies: Number(payload.active_cryptocurrencies ?? 0),
    };
    const fetchedAt = new Date().toISOString();

    await docRef.set({ data: parsed, fetchedAt });

    return {
      data: parsed,
      lastUpdated: fetchedAt,
      stale: false,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch global market data.";
    if (cached?.data) {
      return {
        data: cached.data,
        lastUpdated: cached.fetchedAt,
        stale: true,
        error: message,
      };
    }
    throw err;
  }
}

interface RawMarketChartResponse {
  prices?: [number, number][];
}

interface ChartCacheDoc {
  // Stored as flat array of objects because Firestore forbids nested arrays
  points: Array<{ t: number; p: number }>;
  fetchedAt: string;
}

/**
 * Fetches 135 days of daily USD prices for a coin in a single CoinGecko call (>90 days = daily granularity),
 * cached 1 hour in Firestore. Serves 7d, 30d, and 90d charts with full 45-day indicator warmup!
 */
export async function getCoinChart135d(
  coinId: string
): Promise<CachedResponse<{ prices: [number, number][] }>> {
  if (!isFirebaseAdminConfigured()) {
    throw new CoinGeckoError("Firebase Admin SDK is not configured.", 503);
  }

  const safeId = coinId.trim().toLowerCase();
  const db = getAdminDb();
  const docRef = db.collection("cache").doc(`chart_${safeId}`);
  const snap = await docRef.get();
  const cached = snap.exists ? (snap.data() as ChartCacheDoc) : null;

  if (cached && Array.isArray(cached.points) && isFresh(cached.fetchedAt, CHART_TTL_MS)) {
    return {
      data: {
        prices: cached.points.map((pt) => [pt.t, pt.p] as [number, number]),
      },
      lastUpdated: cached.fetchedAt,
      stale: false,
    };
  }

  try {
    const raw = await fetchCoinGecko<RawMarketChartResponse>(
      `/coins/${encodeURIComponent(safeId)}/market_chart`,
      {
        vs_currency: "usd",
        days: 135,
      },
      "coin_market_chart"
    );

    const prices = Array.isArray(raw.prices) ? raw.prices : [];
    const points = prices
      .filter((pair) => Array.isArray(pair) && pair.length >= 2)
      .map(([t, p]) => ({ t: Number(t), p: Number(p) }));
    const fetchedAt = new Date().toISOString();

    await docRef.set({ points, fetchedAt });

    return {
      data: {
        prices: points.map((pt) => [pt.t, pt.p] as [number, number]),
      },
      lastUpdated: fetchedAt,
      stale: false,
    };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch historical chart data.";
    if (cached && Array.isArray(cached.points) && cached.points.length > 0) {
      return {
        data: {
          prices: cached.points.map((pt) => [pt.t, pt.p] as [number, number]),
        },
        lastUpdated: cached.fetchedAt,
        stale: true,
        error: message,
      };
    }
    throw err;
  }
}
