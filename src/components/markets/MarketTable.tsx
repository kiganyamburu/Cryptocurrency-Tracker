"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  Loader2,
  Search,
  Star,
  TrendingDown,
  TrendingUp,
} from "lucide-react";
import type { CoinMarket } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";
import { formatCompactUsd, formatPercent, formatUsd } from "@/lib/format";
import { MiniSparkline } from "./MiniSparkline";

type MarketTab = "all" | "gainers" | "losers" | "watchlist";
type SortField =
  | "rank"
  | "name"
  | "price"
  | "change24h"
  | "change7d"
  | "marketCap"
  | "volume";
type SortDir = "asc" | "desc";

interface RemoteSearchItem {
  id: string;
  symbol: string;
  name: string;
  image: string;
  market_cap_rank: number | null;
}

interface MarketTableProps {
  coins: CoinMarket[];
  watchlistIds: Set<string>;
  togglingCoinId: string | null;
  onToggleWatchlist: (coin: {
    id: string;
    symbol: string;
    name: string;
    image: string;
  }) => Promise<void>;
}

const PAGE_SIZE = 50;

export function MarketTable({
  coins,
  watchlistIds,
  togglingCoinId,
  onToggleWatchlist,
}: MarketTableProps) {
  const { authFetch } = useAuth();
  const [tab, setTab] = useState<MarketTab>("all");
  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("rank");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [page, setPage] = useState(1);

  const [remoteResults, setRemoteResults] = useState<RemoteSearchItem[] | null>(null);
  const [searchingRemote, setSearchingRemote] = useState(false);

  const handleTabChange = (nextTab: MarketTab) => {
    setTab(nextTab);
    setPage(1);
    setRemoteResults(null);
    if (nextTab === "gainers") {
      setSortField("change24h");
      setSortDir("desc");
    } else if (nextTab === "losers") {
      setSortField("change24h");
      setSortDir("asc");
    } else {
      setSortField("rank");
      setSortDir("asc");
    }
  };

  const handleSort = (field: SortField) => {
    setPage(1);
    if (sortField === field) {
      setSortDir((prev) => (prev === "asc" ? "desc" : "asc"));
    } else {
      setSortField(field);
      setSortDir(field === "rank" || field === "name" ? "asc" : "desc");
    }
  };

  const handleRemoteSearch = async () => {
    const q = search.trim();
    if (!q) return;
    setSearchingRemote(true);
    try {
      const res = await authFetch(
        `/api/coins/search?q=${encodeURIComponent(q)}&remote=true`
      );
      const json = await res.json();
      if (res.ok && Array.isArray(json.results)) {
        setRemoteResults(json.results);
      }
    } finally {
      setSearchingRemote(false);
    }
  };

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();

    let list = coins.filter((c) => {
      if (tab === "watchlist" && !watchlistIds.has(c.id)) return false;
      if (
        tab === "gainers" &&
        (c.price_change_percentage_24h === null ||
          c.price_change_percentage_24h <= 0)
      ) {
        return false;
      }
      if (
        tab === "losers" &&
        (c.price_change_percentage_24h === null ||
          c.price_change_percentage_24h >= 0)
      ) {
        return false;
      }
      if (q) {
        return (
          c.name.toLowerCase().includes(q) ||
          c.symbol.toLowerCase().includes(q) ||
          c.id.toLowerCase().includes(q)
        );
      }
      return true;
    });

    list = [...list].sort((a, b) => {
      let cmp = 0;
      switch (sortField) {
        case "rank":
          cmp = (a.market_cap_rank ?? 999999) - (b.market_cap_rank ?? 999999);
          break;
        case "name":
          cmp = a.name.localeCompare(b.name);
          break;
        case "price":
          cmp = a.current_price - b.current_price;
          break;
        case "change24h":
          cmp =
            (a.price_change_percentage_24h ?? -9999) -
            (b.price_change_percentage_24h ?? -9999);
          break;
        case "change7d":
          cmp =
            (a.price_change_percentage_7d_in_currency ?? -9999) -
            (b.price_change_percentage_7d_in_currency ?? -9999);
          break;
        case "marketCap":
          cmp = a.market_cap - b.market_cap;
          break;
        case "volume":
          cmp = a.total_volume - b.total_volume;
          break;
      }
      return sortDir === "asc" ? cmp : -cmp;
    });

    if ((tab === "gainers" || tab === "losers") && !q) {
      return list.slice(0, 25);
    }
    return list;
  }, [coins, tab, search, sortField, sortDir, watchlistIds]);

  const totalPages = Math.max(1, Math.ceil(filteredAndSorted.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const paginated = filteredAndSorted.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE
  );

  const renderSortIcon = (field: SortField) => {
    if (sortField !== field) {
      return <ArrowUpDown className="h-3.5 w-3.5 opacity-40" aria-hidden="true" />;
    }
    return sortDir === "asc" ? (
      <ArrowUp className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
    ) : (
      <ArrowDown className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
    );
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      {/* Toolbar: Tabs + Search */}
      <div className="flex flex-col gap-3 border-b border-slate-200 p-4 lg:flex-row lg:items-center lg:justify-between dark:border-slate-800">
        <div className="flex flex-wrap items-center gap-1.5" role="tablist">
          {(
            [
              { key: "all", label: "All (Top 250)", icon: null },
              { key: "gainers", label: "Top Gainers", icon: TrendingUp },
              { key: "losers", label: "Top Losers", icon: TrendingDown },
              {
                key: "watchlist",
                label: `Watchlist (${watchlistIds.size})`,
                icon: Star,
              },
            ] as const
          ).map(({ key, label, icon: Icon }) => (
            <button
              key={key}
              type="button"
              role="tab"
              aria-selected={tab === key}
              onClick={() => handleTabChange(key)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                tab === key
                  ? "bg-indigo-600 text-white shadow-xs"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {Icon && <Icon className="h-3.5 w-3.5" aria-hidden="true" />}
              <span>{label}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
              setRemoteResults(null);
            }}
            placeholder="Search coins by name or symbol..."
            aria-label="Search coins"
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
        </div>
      </div>

      {/* Remote search results panel if user searched outside top 250 */}
      {remoteResults && (
        <div className="border-b border-slate-200 bg-indigo-50/50 p-4 dark:border-slate-800 dark:bg-indigo-950/20">
          <div className="mb-2 flex items-center justify-between">
            <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-200">
              All CoinGecko results for &ldquo;{search.trim()}&rdquo;
            </p>
            <button
              type="button"
              onClick={() => setRemoteResults(null)}
              className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Close
            </button>
          </div>
          {remoteResults.length === 0 ? (
            <p className="text-xs text-slate-500">No coins found on CoinGecko.</p>
          ) : (
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {remoteResults.slice(0, 9).map((c) => {
                const isWatched = watchlistIds.has(c.id);
                return (
                  <div
                    key={c.id}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2 dark:border-slate-800 dark:bg-slate-900"
                  >
                    <Link
                      href={`/coins/${encodeURIComponent(c.id)}`}
                      className="flex min-w-0 items-center gap-2 hover:text-indigo-600 dark:hover:text-indigo-400"
                    >
                      {c.image && (
                        <Image
                          src={c.image}
                          alt={c.symbol}
                          width={20}
                          height={20}
                          unoptimized
                          className="h-5 w-5 rounded-full object-cover"
                        />
                      )}
                      <span className="truncate text-sm font-medium text-slate-900 dark:text-white">
                        {c.name}
                      </span>
                      <span className="text-xs uppercase text-slate-400">
                        {c.symbol}
                      </span>
                    </Link>
                    <button
                      type="button"
                      disabled={togglingCoinId === c.id}
                      onClick={() => void onToggleWatchlist(c)}
                      aria-label={isWatched ? "Remove from watchlist" : "Add to watchlist"}
                      className="p-1 text-slate-400 hover:text-amber-500"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          isWatched ? "fill-amber-400 text-amber-400" : ""
                        }`}
                      />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {paginated.length === 0 ? (
        <div className="px-5 py-12 text-center">
          <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
            {tab === "watchlist"
              ? "Your watchlist is empty."
              : "No matching coins in the top 250."}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {tab === "watchlist"
              ? "Click the star icon next to any coin to track it here."
              : "Try another keyword or search all coins on CoinGecko."}
          </p>
          {search.trim().length >= 2 && (
            <button
              type="button"
              onClick={handleRemoteSearch}
              disabled={searchingRemote}
              className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
            >
              {searchingRemote && (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              )}
              <span>Search all CoinGecko coins for &ldquo;{search.trim()}&rdquo;</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                  <th className="w-10 px-4 py-3" aria-label="Watchlist" />
                  <th className="px-3 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort("rank")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>#</span>
                      {renderSortIcon("rank")}
                    </button>
                  </th>
                  <th className="px-4 py-3">
                    <button
                      type="button"
                      onClick={() => handleSort("name")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>Coin</span>
                      {renderSortIcon("name")}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort("price")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>Price</span>
                      {renderSortIcon("price")}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort("change24h")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>24h %</span>
                      {renderSortIcon("change24h")}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort("change7d")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>7d %</span>
                      {renderSortIcon("change7d")}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort("marketCap")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>Market Cap</span>
                      {renderSortIcon("marketCap")}
                    </button>
                  </th>
                  <th className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleSort("volume")}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-white"
                    >
                      <span>24h Volume</span>
                      {renderSortIcon("volume")}
                    </button>
                  </th>
                  <th className="px-5 py-3 text-right">7d Trend</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {paginated.map((coin) => {
                  const isWatched = watchlistIds.has(coin.id);
                  const ch24 = coin.price_change_percentage_24h;
                  const ch7 = coin.price_change_percentage_7d_in_currency;

                  return (
                    <tr
                      key={coin.id}
                      className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          disabled={togglingCoinId === coin.id}
                          onClick={() =>
                            void onToggleWatchlist({
                              id: coin.id,
                              symbol: coin.symbol,
                              name: coin.name,
                              image: coin.image,
                            })
                          }
                          aria-label={
                            isWatched
                              ? `Remove ${coin.name} from watchlist`
                              : `Add ${coin.name} to watchlist`
                          }
                          className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition hover:bg-amber-50 hover:text-amber-500 disabled:opacity-40 dark:hover:bg-amber-950/40"
                        >
                          <Star
                            className={`h-4 w-4 ${
                              isWatched
                                ? "fill-amber-400 text-amber-400"
                                : ""
                            }`}
                          />
                        </button>
                      </td>
                      <td className="tabular-nums px-3 py-3 text-xs font-medium text-slate-500 dark:text-slate-400">
                        {coin.market_cap_rank ?? "—"}
                      </td>
                      <td className="px-4 py-3">
                        <Link
                          href={`/coins/${encodeURIComponent(coin.id)}`}
                          className="group flex items-center gap-2.5"
                        >
                          {coin.image ? (
                            <Image
                              src={coin.image}
                              alt={coin.symbol}
                              width={28}
                              height={28}
                              unoptimized
                              className="h-7 w-7 shrink-0 rounded-full bg-slate-100 object-cover dark:bg-slate-800"
                            />
                          ) : (
                            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold uppercase text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                              {coin.symbol.slice(0, 3)}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                              {coin.name}
                            </p>
                            <p className="text-xs uppercase text-slate-400">
                              {coin.symbol}
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right font-semibold text-slate-900 dark:text-white">
                        {formatUsd(coin.current_price)}
                      </td>
                      <td
                        className={`tabular-nums px-4 py-3 text-right font-medium ${
                          ch24 === null
                            ? "text-slate-400"
                            : ch24 >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatPercent(ch24)}
                      </td>
                      <td
                        className={`tabular-nums px-4 py-3 text-right font-medium ${
                          ch7 === null
                            ? "text-slate-400"
                            : ch7 >= 0
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatPercent(ch7)}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                        {formatCompactUsd(coin.market_cap)}
                      </td>
                      <td className="tabular-nums px-4 py-3 text-right text-slate-600 dark:text-slate-400">
                        {formatCompactUsd(coin.total_volume)}
                      </td>
                      <td className="px-5 py-3 text-right">
                        <MiniSparkline
                          prices={coin.sparkline_in_7d?.price}
                          positive={ch7 !== null ? ch7 >= 0 : undefined}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden">
            {paginated.map((coin) => {
              const isWatched = watchlistIds.has(coin.id);
              const ch24 = coin.price_change_percentage_24h;
              return (
                <div
                  key={coin.id}
                  className="flex items-center justify-between gap-3 px-4 py-3.5"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <button
                      type="button"
                      disabled={togglingCoinId === coin.id}
                      onClick={() =>
                        void onToggleWatchlist({
                          id: coin.id,
                          symbol: coin.symbol,
                          name: coin.name,
                          image: coin.image,
                        })
                      }
                      aria-label={isWatched ? "Remove from watchlist" : "Add to watchlist"}
                      className="shrink-0 text-slate-400 hover:text-amber-500"
                    >
                      <Star
                        className={`h-4 w-4 ${
                          isWatched ? "fill-amber-400 text-amber-400" : ""
                        }`}
                      />
                    </button>
                    <Link
                      href={`/coins/${encodeURIComponent(coin.id)}`}
                      className="flex min-w-0 items-center gap-2.5"
                    >
                      {coin.image && (
                        <Image
                          src={coin.image}
                          alt={coin.symbol}
                          width={28}
                          height={28}
                          unoptimized
                          className="h-7 w-7 shrink-0 rounded-full object-cover"
                        />
                      )}
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                          {coin.name}
                        </p>
                        <p className="text-xs uppercase text-slate-400">
                          #{coin.market_cap_rank ?? "—"} · {coin.symbol} · MCap{" "}
                          {formatCompactUsd(coin.market_cap)}
                        </p>
                      </div>
                    </Link>
                  </div>
                  <div className="tabular-nums shrink-0 text-right">
                    <p className="text-sm font-semibold text-slate-900 dark:text-white">
                      {formatUsd(coin.current_price)}
                    </p>
                    <p
                      className={`text-xs font-medium ${
                        ch24 === null
                          ? "text-slate-400"
                          : ch24 >= 0
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {formatPercent(ch24)}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Pagination + Remote search helper */}
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 px-5 py-3 text-xs text-slate-500 dark:border-slate-800 dark:text-slate-400">
            <div className="flex items-center gap-3">
              <span>
                Showing {(safePage - 1) * PAGE_SIZE + 1}–
                {Math.min(safePage * PAGE_SIZE, filteredAndSorted.length)} of{" "}
                {filteredAndSorted.length}
              </span>
              {search.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={handleRemoteSearch}
                  disabled={searchingRemote}
                  className="font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                >
                  {searchingRemote ? "Searching..." : "Search all CoinGecko coins"}
                </button>
              )}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  className="rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Previous
                </button>
                <span className="tabular-nums">
                  Page {safePage} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  className="rounded-lg border border-slate-200 px-3 py-1 font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
