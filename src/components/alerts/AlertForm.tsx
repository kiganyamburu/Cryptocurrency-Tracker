"use client";

import { useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import { ArrowDownRight, ArrowUpRight, BellPlus, Loader2, Search } from "lucide-react";
import type { AlertCondition, CoinMarket } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";
import { alertInputSchema } from "@/lib/validation/schemas";
import { formatUsd } from "@/lib/format";
import { StatusBanner } from "@/components/ui/StatusBanner";

interface SelectedCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price?: number;
}

interface AlertFormProps {
  topCoins: CoinMarket[];
  initialCoin?: SelectedCoin | null;
  onCreated: () => Promise<void>;
}

export function AlertForm({
  topCoins,
  initialCoin = null,
  onCreated,
}: AlertFormProps) {
  const { authFetch } = useAuth();

  const [selectedCoin, setSelectedCoin] = useState<SelectedCoin | null>(
    () => initialCoin
  );
  const [searchQuery, setSearchQuery] = useState("");
  const [remoteResults, setRemoteResults] = useState<SelectedCoin[] | null>(
    null
  );
  const [searchingRemote, setSearchingRemote] = useState(false);

  const [condition, setCondition] = useState<AlertCondition>("above");
  const [targetPriceStr, setTargetPriceStr] = useState("");
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const localMatches = useMemo<SelectedCoin[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? topCoins.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.symbol.toLowerCase().includes(q) ||
            c.id.toLowerCase().includes(q)
        )
      : topCoins.slice(0, 10);

    return list.slice(0, 18).map((c) => ({
      id: c.id,
      symbol: c.symbol,
      name: c.name,
      image: c.image,
      current_price: c.current_price,
    }));
  }, [topCoins, searchQuery]);

  const handleRemoteSearch = async () => {
    const q = searchQuery.trim();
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

  const applyPreset = (pctDelta: number) => {
    const base = selectedCoin?.current_price;
    if (!base || base <= 0) return;
    const raw = base * (1 + pctDelta / 100);
    const formatted =
      raw >= 100
        ? raw.toFixed(2)
        : raw >= 1
          ? raw.toFixed(4)
          : Number(raw.toPrecision(5)).toString();
    setCondition(pctDelta >= 0 ? "above" : "below");
    setTargetPriceStr(formatted);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    if (!selectedCoin) {
      setFieldErrors({ coinId: "Please select a coin first." });
      return;
    }

    const parsed = alertInputSchema.safeParse({
      coinId: selectedCoin.id,
      coinSymbol: selectedCoin.symbol,
      coinName: selectedCoin.name,
      coinImage: selectedCoin.image,
      condition,
      targetPrice: Number(targetPriceStr),
    });

    if (!parsed.success) {
      const errs: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errs[key]) errs[key] = issue.message;
      }
      setFieldErrors(errs);
      return;
    }

    setSubmitting(true);
    try {
      const res = await authFetch("/api/alerts", {
        method: "POST",
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json.error || "Failed to create alert.");
        return;
      }
      setTargetPriceStr("");
      await onCreated();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Network error creating alert."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const displayedResults = remoteResults ?? localMatches;

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center gap-2">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
          <BellPlus className="h-4 w-4" aria-hidden="true" />
        </div>
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Create Price Alert
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Triggers once when checked every 15 minutes via cron-job.org
          </p>
        </div>
      </div>

      {submitError && (
        <StatusBanner variant="error" className="mb-4">
          {submitError}
        </StatusBanner>
      )}

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        {/* Coin picker */}
        <div>
          <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Coin
          </label>
          {selectedCoin ? (
            <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-950">
              <div className="flex min-w-0 items-center gap-2.5">
                {selectedCoin.image && (
                  <Image
                    src={selectedCoin.image}
                    alt={selectedCoin.symbol}
                    width={24}
                    height={24}
                    unoptimized
                    className="h-6 w-6 shrink-0 rounded-full object-cover"
                  />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                    {selectedCoin.name}{" "}
                    <span className="text-xs font-normal uppercase text-slate-400">
                      {selectedCoin.symbol}
                    </span>
                  </p>
                  {selectedCoin.current_price !== undefined &&
                    selectedCoin.current_price > 0 && (
                      <p className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                        Current price: {formatUsd(selectedCoin.current_price)}
                      </p>
                    )}
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  setSelectedCoin(null);
                  setTargetPriceStr("");
                }}
                className="text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400"
              >
                Change
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <div className="relative">
                <Search
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                  aria-hidden="true"
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setRemoteResults(null);
                  }}
                  placeholder="Search coins (e.g. Bitcoin, ETH, SOL)..."
                  className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                />
              </div>
              <div className="max-h-40 overflow-y-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
                {displayedResults.length === 0 ? (
                  <p className="p-3 text-center text-xs text-slate-500">
                    No match in top 250.
                  </p>
                ) : (
                  displayedResults.map((coin) => (
                    <button
                      key={coin.id}
                      type="button"
                      onClick={() => {
                        setSelectedCoin(coin);
                        setSearchQuery("");
                        setRemoteResults(null);
                      }}
                      className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                    >
                      <div className="flex min-w-0 items-center gap-2">
                        {coin.image && (
                          <Image
                            src={coin.image}
                            alt={coin.symbol}
                            width={20}
                            height={20}
                            unoptimized
                            className="h-5 w-5 rounded-full object-cover"
                          />
                        )}
                        <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                          {coin.name}
                        </span>
                        <span className="text-xs uppercase text-slate-400">
                          {coin.symbol}
                        </span>
                      </div>
                      {coin.current_price !== undefined && (
                        <span className="tabular-nums text-xs text-slate-500">
                          {formatUsd(coin.current_price)}
                        </span>
                      )}
                    </button>
                  ))
                )}
              </div>
              {searchQuery.trim().length >= 2 && (
                <button
                  type="button"
                  onClick={handleRemoteSearch}
                  disabled={searchingRemote}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:underline disabled:opacity-50 dark:text-indigo-400"
                >
                  {searchingRemote && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                  )}
                  <span>
                    Search all CoinGecko coins for &ldquo;{searchQuery.trim()}&rdquo;
                  </span>
                </button>
              )}
            </div>
          )}
          {fieldErrors.coinId && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {fieldErrors.coinId}
            </p>
          )}
        </div>

        {/* Condition toggle */}
        <div>
          <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
            Condition
          </span>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setCondition("above")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-sm font-semibold transition ${
                condition === "above"
                  ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400"
              }`}
            >
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              <span>Rises above</span>
            </button>
            <button
              type="button"
              onClick={() => setCondition("below")}
              className={`inline-flex items-center justify-center gap-1.5 rounded-xl border py-2 text-sm font-semibold transition ${
                condition === "below"
                  ? "border-rose-500 bg-rose-50 text-rose-700 dark:border-rose-600 dark:bg-rose-950/60 dark:text-rose-300"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400"
              }`}
            >
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
              <span>Drops below</span>
            </button>
          </div>
        </div>

        {/* Target price */}
        <div>
          <label
            htmlFor="alert-target-price"
            className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
          >
            Target Price (USD)
          </label>
          <input
            id="alert-target-price"
            type="number"
            step="any"
            min="0"
            value={targetPriceStr}
            onChange={(e) => setTargetPriceStr(e.target.value)}
            placeholder="0.00"
            className="tabular-nums w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
          />
          {fieldErrors.targetPrice && (
            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
              {fieldErrors.targetPrice}
            </p>
          )}

          {selectedCoin?.current_price !== undefined &&
            selectedCoin.current_price > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {[-10, -5, 5, 10].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => applyPreset(pct)}
                    className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-600 hover:border-indigo-300 hover:text-indigo-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:text-indigo-300"
                  >
                    {pct > 0 ? `+${pct}%` : `${pct}%`}
                  </button>
                ))}
              </div>
            )}
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-50"
        >
          {submitting && (
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          )}
          <span>Create Alert</span>
        </button>
      </form>
    </div>
  );
}
