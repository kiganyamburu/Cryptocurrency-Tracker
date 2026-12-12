"use client";

import { use, useCallback, useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, Bell, RefreshCw, Star } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { CoinMarket } from "@/lib/types";
import type { ChartIndicatorsResult } from "@/lib/calculations/indicators";
import { formatPercent, formatRelativeTime, formatUsd } from "@/lib/format";
import { PageLoadingSkeleton } from "@/components/ui/Skeleton";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { StaleDataBanner } from "@/components/ui/StaleDataBanner";
import { CoinPriceChart } from "@/components/coin/CoinPriceChart";
import { RsiChart } from "@/components/coin/RsiChart";
import { CoinStatsGrid } from "@/components/coin/CoinStatsGrid";

interface CoinChartApiResponse {
  coinId: string;
  windowDays: 7 | 30 | 90;
  coin: CoinMarket | null;
  indicators: ChartIndicatorsResult;
  lastUpdated: string | null;
  marketLastUpdated?: string | null;
  stale: boolean;
  error?: string;
}

export default function CoinDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);
  const coinId = decodeURIComponent(id).toLowerCase();
  const { authFetch } = useAuth();

  const [windowDays, setWindowDays] = useState<7 | 30 | 90>(30);
  const [data, setData] = useState<CoinChartApiResponse | null>(null);
  const [isWatched, setIsWatched] = useState(false);
  const [togglingWatch, setTogglingWatch] = useState(false);

  const [loading, setLoading] = useState(true);
  const [switching, setSwitching] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchCoinData = useCallback(
    async (days: 7 | 30 | 90) => {
      const [chartRes, watchRes] = await Promise.all([
        authFetch(`/api/coins/${encodeURIComponent(coinId)}/chart?days=${days}`),
        authFetch("/api/watchlist"),
      ]);

      const chartJson = await chartRes.json();
      if (!chartRes.ok) {
        throw new Error(chartJson.error || "Failed to load coin data.");
      }

      let watched = false;
      if (watchRes.ok) {
        const watchJson = await watchRes.json();
        const items: Array<{ coinId: string }> = Array.isArray(watchJson.watchlist)
          ? watchJson.watchlist
          : [];
        watched = items.some((w) => w.coinId === coinId);
      }

      return { chart: chartJson as CoinChartApiResponse, watched };
    },
    [authFetch, coinId]
  );

  useEffect(() => {
    let active = true;
    fetchCoinData(windowDays)
      .then((res) => {
        if (!active) return;
        setData(res.chart);
        setIsWatched(res.watched);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load coin page.");
      })
      .finally(() => {
        if (active) {
          setLoading(false);
          setSwitching(false);
        }
      });
    return () => {
      active = false;
    };
  }, [fetchCoinData, windowDays]);

  const handleWindowChange = (nextDays: 7 | 30 | 90) => {
    if (nextDays === windowDays) return;
    setSwitching(true);
    setWindowDays(nextDays);
  };

  const handleRefresh = async () => {
    setSwitching(true);
    setError(null);
    try {
      const res = await fetchCoinData(windowDays);
      setData(res.chart);
      setIsWatched(res.watched);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh coin data.");
    } finally {
      setSwitching(false);
    }
  };

  const handleToggleWatchlist = async () => {
    const coin = data?.coin;
    setTogglingWatch(true);
    try {
      if (isWatched) {
        const res = await authFetch(
          `/api/watchlist?coinId=${encodeURIComponent(coinId)}`,
          { method: "DELETE" }
        );
        if (res.ok) setIsWatched(false);
      } else {
        const res = await authFetch("/api/watchlist", {
          method: "POST",
          body: JSON.stringify({
            coinId,
            coinSymbol: coin?.symbol || coinId.slice(0, 6),
            coinName: coin?.name || coinId,
            coinImage: coin?.image || "",
          }),
        });
        if (res.ok) setIsWatched(true);
      }
    } finally {
      setTogglingWatch(false);
    }
  };

  if (loading) {
    return <PageLoadingSkeleton />;
  }

  const coin = data?.coin ?? null;
  const ch24 = coin?.price_change_percentage_24h ?? null;
  const displayPrice =
    coin?.current_price ?? data?.indicators.latestPrice ?? null;

  return (
    <div className="space-y-6">
      {/* Breadcrumb & actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link
          href="/markets"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 transition hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back to Markets</span>
        </Link>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={togglingWatch}
            onClick={() => void handleToggleWatchlist()}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3.5 py-2 text-sm font-medium transition disabled:opacity-50 ${
              isWatched
                ? "border-amber-300 bg-amber-50 text-amber-800 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300"
                : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            }`}
          >
            <Star
              className={`h-4 w-4 ${isWatched ? "fill-amber-400 text-amber-400" : ""}`}
              aria-hidden="true"
            />
            <span>{isWatched ? "Watchlisted" : "Watchlist"}</span>
          </button>

          <Link
            href={`/alerts?coin=${encodeURIComponent(coinId)}`}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <Bell className="h-4 w-4" aria-hidden="true" />
            <span>Set Alert</span>
          </Link>

          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={switching}
            aria-label="Refresh coin data"
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-4 w-4 ${switching ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {error && (
        <StatusBanner variant="error" title="Could not load coin details">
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

      {data && (
        <StaleDataBanner
          stale={data.stale}
          lastUpdated={data.lastUpdated}
          error={data.error}
        />
      )}

      {/* Coin Header Card */}
      <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-2xs sm:flex-row sm:items-center dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-4">
          {coin?.image ? (
            <Image
              src={coin.image}
              alt={coin.symbol}
              width={48}
              height={48}
              unoptimized
              className="h-12 w-12 rounded-full bg-slate-100 object-cover dark:bg-slate-800"
            />
          ) : (
            <div className="flex h-12 w-12 items-center justify-center rounded-full bg-indigo-100 text-sm font-bold uppercase text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
              {(coin?.symbol || coinId).slice(0, 3)}
            </div>
          )}
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
                {coin?.name || coinId}
              </h2>
              {coin?.symbol && (
                <span className="rounded-lg bg-slate-100 px-2 py-0.5 text-xs font-semibold uppercase text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                  {coin.symbol}
                </span>
              )}
              {coin?.market_cap_rank && (
                <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-xs font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
                  Rank #{coin.market_cap_rank}
                </span>
              )}
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {data?.lastUpdated
                ? `Chart cached ${formatRelativeTime(data.lastUpdated)} · USD`
                : "USD market data"}
            </p>
          </div>
        </div>

        <div className="tabular-nums sm:text-right">
          <p className="text-3xl font-bold tracking-tight text-slate-900 dark:text-white">
            {formatUsd(displayPrice)}
          </p>
          {ch24 !== null && (
            <p
              className={`mt-1 text-sm font-semibold ${
                ch24 >= 0
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {formatPercent(ch24)} (24h)
            </p>
          )}
        </div>
      </div>

      {/* Price + Moving Averages Chart */}
      {data && (
        <CoinPriceChart
          points={data.indicators.points}
          windowDays={windowDays}
          onWindowChange={handleWindowChange}
          periodChangeUsd={data.indicators.periodChangeUsd}
          periodChangePct={data.indicators.periodChangePct}
          latestSma7={data.indicators.latestSma7}
          latestSma30={data.indicators.latestSma30}
          switching={switching}
        />
      )}

      {/* 14-Day RSI Sub-Chart */}
      {data && (
        <RsiChart
          points={data.indicators.points}
          latestRsi14={data.indicators.latestRsi14}
        />
      )}

      {/* Market Stats Grid */}
      <CoinStatsGrid coin={coin} />
    </div>
  );
}
