"use client";

import { useCallback, useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { CoinMarket, GlobalMarketData } from "@/lib/types";
import { formatRelativeTime } from "@/lib/format";
import { PageLoadingSkeleton } from "@/components/ui/Skeleton";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { StaleDataBanner } from "@/components/ui/StaleDataBanner";
import { GlobalStatsBar } from "@/components/markets/GlobalStatsBar";
import { MarketTable } from "@/components/markets/MarketTable";

interface WatchlistEntry {
  coinId: string;
}

export default function MarketsPage() {
  const { authFetch } = useAuth();

  const [coins, setCoins] = useState<CoinMarket[]>([]);
  const [globalData, setGlobalData] = useState<GlobalMarketData | null>(null);
  const [watchlistIds, setWatchlistIds] = useState<Set<string>>(() => new Set());
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [staleError, setStaleError] = useState<string | undefined>(undefined);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [togglingCoinId, setTogglingCoinId] = useState<string | null>(null);

  const fetchMarketsPayload = useCallback(async () => {
    const [watchRes, globalRes] = await Promise.all([
      authFetch("/api/watchlist"),
      authFetch("/api/coins/global"),
    ]);

    const watchJson = await watchRes.json();
    if (!watchRes.ok) {
      throw new Error(watchJson.error || "Failed to load watchlist.");
    }
    const watchItems: WatchlistEntry[] = Array.isArray(watchJson.watchlist)
      ? watchJson.watchlist
      : [];
    const watchSet = new Set(watchItems.map((w) => w.coinId));

    const extraIds = Array.from(watchSet);
    const query =
      extraIds.length > 0
        ? `?extraIds=${encodeURIComponent(extraIds.join(","))}`
        : "";
    const mktRes = await authFetch(`/api/coins/markets${query}`);
    const mktJson = await mktRes.json();
    if (!mktRes.ok) {
      throw new Error(mktJson.error || "Failed to load market rankings.");
    }

    const globalJson = globalRes.ok ? await globalRes.json() : null;

    return {
      coins: (Array.isArray(mktJson.coins) ? mktJson.coins : []) as CoinMarket[],
      global: (globalJson?.data ?? null) as GlobalMarketData | null,
      watchSet,
      lastUpdated: (mktJson.lastUpdated as string | null) ?? null,
      stale: Boolean(mktJson.stale || globalJson?.stale),
      staleError: (mktJson.error || globalJson?.error) as string | undefined,
    };
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    fetchMarketsPayload()
      .then((res) => {
        if (!active) return;
        setCoins(res.coins);
        setGlobalData(res.global);
        setWatchlistIds(res.watchSet);
        setLastUpdated(res.lastUpdated);
        setStale(res.stale);
        setStaleError(res.staleError);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load market data."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchMarketsPayload]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetchMarketsPayload();
      setCoins(res.coins);
      setGlobalData(res.global);
      setWatchlistIds(res.watchSet);
      setLastUpdated(res.lastUpdated);
      setStale(res.stale);
      setStaleError(res.staleError);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to refresh market data."
      );
    } finally {
      setRefreshing(false);
    }
  };

  const handleToggleWatchlist = async (coin: {
    id: string;
    symbol: string;
    name: string;
    image: string;
  }) => {
    setTogglingCoinId(coin.id);
    const currentlyWatched = watchlistIds.has(coin.id);

    try {
      if (currentlyWatched) {
        const res = await authFetch(
          `/api/watchlist?coinId=${encodeURIComponent(coin.id)}`,
          { method: "DELETE" }
        );
        if (!res.ok) {
          const json = await res.json();
          throw new Error(json.error || "Failed to update watchlist.");
        }
        setWatchlistIds((prev) => {
          const next = new Set(prev);
          next.delete(coin.id);
          return next;
        });
      } else {
        const res = await authFetch("/api/watchlist", {
          method: "POST",
          body: JSON.stringify({
            coinId: coin.id,
            coinSymbol: coin.symbol,
            coinName: coin.name,
            coinImage: coin.image,
          }),
        });
        if (!res.ok) {
          const json = await res.json();
          throw new Error(json.error || "Failed to update watchlist.");
        }
        setWatchlistIds((prev) => {
          const next = new Set(prev);
          next.add(coin.id);
          return next;
        });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not update watchlist."
      );
    } finally {
      setTogglingCoinId(null);
    }
  };

  if (loading) {
    return <PageLoadingSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Crypto Markets
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lastUpdated
              ? `Updated ${formatRelativeTime(lastUpdated)} · Click any coin for charts & indicators`
              : "Click any coin to view price charts, moving averages, and RSI"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void handleRefresh()}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:self-auto"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <StatusBanner variant="error" title="Market data error">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void handleRefresh()}
              className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500"
            >
              Retry
            </button>
          </div>
        </StatusBanner>
      )}

      <StaleDataBanner stale={stale} lastUpdated={lastUpdated} error={staleError} />

      <GlobalStatsBar global={globalData} />

      <MarketTable
        coins={coins}
        watchlistIds={watchlistIds}
        togglingCoinId={togglingCoinId}
        onToggleWatchlist={handleToggleWatchlist}
      />
    </div>
  );
}
