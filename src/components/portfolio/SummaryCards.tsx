"use client";

import { ArrowDownRight, ArrowUpRight, DollarSign, Layers, TrendingUp, Wallet } from "lucide-react";
import type { PortfolioSummary } from "@/lib/calculations/portfolio";
import { formatPercent, formatUsd } from "@/lib/format";

interface SummaryCardsProps {
  summary: PortfolioSummary;
}

export function SummaryCards({ summary }: SummaryCardsProps) {
  const is24hPositive = summary.total24hChangeUsd >= 0;
  const isUnrealizedPositive = summary.totalUnrealizedPnl >= 0;
  const isRealizedPositive = summary.totalRealizedPnl >= 0;

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
      {/* Total Portfolio Value */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Value
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
            <Wallet className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <p className="tabular-nums mt-3 text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
          {formatUsd(summary.totalValue)}
        </p>
        <p className="tabular-nums mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          Cost basis: {formatUsd(summary.totalCostBasis)}
        </p>
      </div>

      {/* 24h Change */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            24h Change
          </span>
          <div
            className={`flex h-8 w-8 items-center justify-center rounded-lg ${
              is24hPositive
                ? "bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-400"
                : "bg-rose-50 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400"
            }`}
          >
            {is24hPositive ? (
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ArrowDownRight className="h-4 w-4" aria-hidden="true" />
            )}
          </div>
        </div>
        <p
          className={`tabular-nums mt-3 text-2xl font-bold tracking-tight ${
            is24hPositive
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-rose-600 dark:text-rose-400"
          }`}
        >
          {formatUsd(summary.total24hChangeUsd, true)}
        </p>
        <p
          className={`tabular-nums mt-1.5 text-xs font-medium ${
            is24hPositive
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-rose-600 dark:text-rose-400"
          }`}
        >
          {formatPercent(summary.total24hChangePct)} today
        </p>
      </div>

      {/* Unrealized P&L */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Unrealized P&amp;L
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            <TrendingUp className="h-4 w-4" aria-hidden="true" />
          </div>
        </div>
        <p
          className={`tabular-nums mt-3 text-2xl font-bold tracking-tight ${
            isUnrealizedPositive
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-rose-600 dark:text-rose-400"
          }`}
        >
          {formatUsd(summary.totalUnrealizedPnl, true)}
        </p>
        <p
          className={`tabular-nums mt-1.5 text-xs font-medium ${
            isUnrealizedPositive
              ? "text-emerald-600 dark:text-emerald-400"
              : "text-rose-600 dark:text-rose-400"
          }`}
        >
          {formatPercent(summary.totalUnrealizedPnlPct)} on open positions
        </p>
      </div>

      {/* Realized P&L */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Realized P&amp;L
          </span>
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {summary.holdings.length > 0 ? (
              <DollarSign className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Layers className="h-4 w-4" aria-hidden="true" />
            )}
          </div>
        </div>
        <p
          className={`tabular-nums mt-3 text-2xl font-bold tracking-tight ${
            summary.totalRealizedPnl === 0
              ? "text-slate-900 dark:text-white"
              : isRealizedPositive
                ? "text-emerald-600 dark:text-emerald-400"
                : "text-rose-600 dark:text-rose-400"
          }`}
        >
          {formatUsd(summary.totalRealizedPnl, true)}
        </p>
        <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
          Average cost · {summary.holdings.length} active{" "}
          {summary.holdings.length === 1 ? "asset" : "assets"}
        </p>
      </div>
    </div>
  );
}
