"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Clock,
  ExternalLink,
  Newspaper,
  RefreshCw,
  Search,
  X,
} from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { NewsItem } from "@/lib/types";
import { formatRelativeTime } from "@/lib/format";
import { PageLoadingSkeleton } from "@/components/ui/Skeleton";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { StaleDataBanner } from "@/components/ui/StaleDataBanner";
import { EmptyState } from "@/components/ui/EmptyState";

const QUICK_COINS = [
  "Bitcoin",
  "Ethereum",
  "Solana",
  "XRP",
  "Dogecoin",
  "Cardano",
  "BNB",
] as const;

const SOURCES: ReadonlyArray<"All" | NewsItem["source"]> = [
  "All",
  "CoinDesk",
  "Cointelegraph",
  "Decrypt",
];

const CLIENT_COIN_ALIASES: Record<string, string[]> = {
  bitcoin: ["bitcoin", "btc"],
  ethereum: ["ethereum", "eth", "ether"],
  solana: ["solana", "sol"],
  xrp: ["xrp", "ripple"],
  dogecoin: ["dogecoin", "doge"],
  cardano: ["cardano", "ada"],
  bnb: ["bnb", "binance coin"],
};

const SOURCE_BADGE: Record<NewsItem["source"], string> = {
  CoinDesk:
    "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
  Cointelegraph:
    "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300",
  Decrypt:
    "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
};

function matchesCoinFilter(title: string, coinFilter: string): boolean {
  const q = coinFilter.trim().toLowerCase();
  if (!q) return true;
  const terms = CLIENT_COIN_ALIASES[q] ?? [q];
  return terms.some((term) => {
    const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const rx =
      term.length <= 4
        ? new RegExp(`\\b${escaped}\\b`, "i")
        : new RegExp(escaped, "i");
    return rx.test(title);
  });
}

export default function NewsPage() {
  const { authFetch } = useAuth();

  const [items, setItems] = useState<NewsItem[]>([]);
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [staleError, setStaleError] = useState<string | undefined>(undefined);
  const [failedSources, setFailedSources] = useState<string[]>([]);

  const [coinFilter, setCoinFilter] = useState("");
  const [sourceFilter, setSourceFilter] = useState<"All" | NewsItem["source"]>(
    "All"
  );

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchNewsPayload = useCallback(async () => {
    const res = await authFetch("/api/news");
    const json = await res.json();
    if (!res.ok) {
      throw new Error(json.error || "Failed to load crypto news.");
    }
    return {
      items: (Array.isArray(json.items) ? json.items : []) as NewsItem[],
      lastUpdated: (json.lastUpdated as string | null) ?? null,
      stale: Boolean(json.stale),
      error: json.error as string | undefined,
      failedSources: (Array.isArray(json.failedSources)
        ? json.failedSources
        : []) as string[],
    };
  }, [authFetch]);

  useEffect(() => {
    let active = true;
    fetchNewsPayload()
      .then((res) => {
        if (!active) return;
        setItems(res.items);
        setLastUpdated(res.lastUpdated);
        setStale(res.stale);
        setStaleError(res.error);
        setFailedSources(res.failedSources);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error ? err.message : "Failed to load crypto news."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchNewsPayload]);

  const handleRefresh = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetchNewsPayload();
      setItems(res.items);
      setLastUpdated(res.lastUpdated);
      setStale(res.stale);
      setStaleError(res.error);
      setFailedSources(res.failedSources);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to refresh news feed."
      );
    } finally {
      setRefreshing(false);
    }
  };

  const filteredItems = useMemo(() => {
    return items.filter((item) => {
      if (sourceFilter !== "All" && item.source !== sourceFilter) return false;
      if (!matchesCoinFilter(item.title, coinFilter)) return false;
      return true;
    });
  }, [items, sourceFilter, coinFilter]);

  if (loading) {
    return <PageLoadingSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Crypto News
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Merged RSS headlines from CoinDesk, Cointelegraph &amp; Decrypt
            {lastUpdated ? ` · Updated ${formatRelativeTime(lastUpdated)}` : ""}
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
        <StatusBanner variant="error" title="Could not load news">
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

      {!stale && failedSources.length > 0 && (
        <StatusBanner variant="info" title="Partial feed update">
          Some feeds were temporarily unavailable ({failedSources.join(", ")}).
          Showing headlines from the remaining sources.
        </StatusBanner>
      )}

      {/* Filter Bar */}
      <div className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {/* Coin name filter */}
          <div className="relative flex-1 sm:max-w-md">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={coinFilter}
              onChange={(e) => setCoinFilter(e.target.value)}
              placeholder="Filter headlines by coin name (e.g. Bitcoin, Solana)..."
              aria-label="Filter news by coin name"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-8 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            {coinFilter && (
              <button
                type="button"
                onClick={() => setCoinFilter("")}
                aria-label="Clear coin filter"
                className="absolute top-1/2 right-2.5 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {/* Source pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {SOURCES.map((src) => (
              <button
                key={src}
                type="button"
                onClick={() => setSourceFilter(src)}
                className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                  sourceFilter === src
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
                }`}
              >
                {src}
              </button>
            ))}
          </div>
        </div>

        {/* Quick coin chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-xs font-medium text-slate-500 dark:text-slate-400">
            Quick filter:
          </span>
          <button
            type="button"
            onClick={() => setCoinFilter("")}
            className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
              coinFilter === ""
                ? "bg-slate-900 text-white dark:bg-white dark:text-slate-900"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-300"
            }`}
          >
            All
          </button>
          {QUICK_COINS.map((coin) => {
            const active = coinFilter.trim().toLowerCase() === coin.toLowerCase();
            return (
              <button
                key={coin}
                type="button"
                onClick={() => setCoinFilter(active ? "" : coin)}
                className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                  active
                    ? "bg-indigo-600 text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-300"
                }`}
              >
                {coin}
              </button>
            );
          })}
        </div>
      </div>

      {/* Headlines List (headline, source, time, and link ONLY) */}
      {filteredItems.length === 0 ? (
        <EmptyState
          icon={<Newspaper className="h-6 w-6" />}
          title="No matching headlines"
          description={
            coinFilter || sourceFilter !== "All"
              ? `No recent headlines matched${
                  coinFilter ? ` "${coinFilter}"` : ""
                }${sourceFilter !== "All" ? ` from ${sourceFilter}` : ""}.`
              : "No headlines are currently available."
          }
          action={
            (coinFilter || sourceFilter !== "All") && (
              <button
                type="button"
                onClick={() => {
                  setCoinFilter("");
                  setSourceFilter("All");
                }}
                className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-500"
              >
                Clear filters
              </button>
            )
          }
        />
      ) : (
        <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
          <div className="border-b border-slate-200 px-5 py-3 text-xs font-medium text-slate-500 dark:border-slate-800 dark:text-slate-400">
            Showing {filteredItems.length}{" "}
            {filteredItems.length === 1 ? "headline" : "headlines"}
          </div>
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredItems.map((item) => (
              <li key={item.id}>
                <a
                  href={item.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-start justify-between gap-4 px-5 py-4 transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                >
                  <div className="min-w-0 flex-1">
                    <h3 className="text-sm font-semibold leading-snug text-slate-900 group-hover:text-indigo-600 dark:text-slate-100 dark:group-hover:text-indigo-400 sm:text-[15px]">
                      {item.title}
                    </h3>
                    <div className="mt-2 flex flex-wrap items-center gap-2.5 text-xs">
                      <span
                        className={`rounded-full px-2.5 py-0.5 font-semibold ${SOURCE_BADGE[item.source]}`}
                      >
                        {item.source}
                      </span>
                      <time
                        dateTime={item.publishedAt}
                        title={new Date(item.publishedAt).toLocaleString()}
                        className="inline-flex items-center gap-1 text-slate-500 dark:text-slate-400"
                      >
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{formatRelativeTime(item.publishedAt)}</span>
                      </time>
                    </div>
                  </div>
                  <ExternalLink
                    className="mt-1 h-4 w-4 shrink-0 text-slate-400 transition group-hover:text-indigo-600 dark:group-hover:text-indigo-400"
                    aria-label="Open article"
                  />
                </a>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
