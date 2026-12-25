"use client";

import { Activity, Bitcoin, Globe, Layers } from "lucide-react";
import type { GlobalMarketData } from "@/lib/types";
import { formatCompactUsd, formatPercent } from "@/lib/format";

interface GlobalStatsBarProps {
  global: GlobalMarketData | null;
}

export function GlobalStatsBar({ global }: GlobalStatsBarProps) {
  if (!global) return null;

  const isCapPos = global.marketCapChangePercentage24h >= 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Market Cap
          </span>
          <Globe className="h-4 w-4 text-indigo-500" aria-hidden="true" />
        </div>
        <div className="tabular-nums mt-2 flex items-baseline gap-2">
          <span className="text-xl font-bold text-slate-900 dark:text-white">
            {formatCompactUsd(global.totalMarketCapUsd)}
          </span>
          <span
            className={`text-xs font-semibold ${
              isCapPos
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
            }`}
          >
            {formatPercent(global.marketCapChangePercentage24h)} (24h)
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            BTC Dominance
          </span>
          <Bitcoin className="h-4 w-4 text-amber-500" aria-hidden="true" />
        </div>
        <div className="tabular-nums mt-2 flex items-baseline gap-2">
          <span className="text-xl font-bold text-slate-900 dark:text-white">
            {global.btcDominance.toFixed(2)}%
          </span>
          <span className="text-xs text-slate-500 dark:text-slate-400">
            ETH {global.ethDominance.toFixed(1)}%
          </span>
        </div>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            24h Global Volume
          </span>
          <Activity className="h-4 w-4 text-emerald-500" aria-hidden="true" />
        </div>
        <p className="tabular-nums mt-2 text-xl font-bold text-slate-900 dark:text-white">
          {formatCompactUsd(global.totalVolume24hUsd)}
        </p>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Active Coins
          </span>
          <Layers className="h-4 w-4 text-slate-500" aria-hidden="true" />
        </div>
        <p className="tabular-nums mt-2 text-xl font-bold text-slate-900 dark:text-white">
          {global.activeCryptocurrencies > 0
            ? global.activeCryptocurrencies.toLocaleString("en-US")
            : "—"}
        </p>
      </div>
    </div>
  );
}
