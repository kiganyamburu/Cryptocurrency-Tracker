"use client";

import Image from "next/image";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { CoinPosition } from "@/lib/calculations/portfolio";
import { formatPercent, formatQuantity, formatUsd } from "@/lib/format";

interface HoldingsTableProps {
  holdings: CoinPosition[];
  onQuickAdd: (coin: {
    coinId: string;
    coinSymbol: string;
    coinName: string;
    coinImage: string;
    currentPrice: number | null;
  }) => void;
}

function CoinAvatar({
  src,
  symbol,
}: {
  src: string;
  symbol: string;
}) {
  if (!src) {
    return (
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold uppercase text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
        {symbol.slice(0, 3)}
      </div>
    );
  }
  return (
    <Image
      src={src}
      alt={symbol.toUpperCase()}
      width={32}
      height={32}
      unoptimized
      className="h-8 w-8 shrink-0 rounded-full bg-slate-100 object-cover dark:bg-slate-800"
    />
  );
}

export function HoldingsTable({ holdings, onQuickAdd }: HoldingsTableProps) {
  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Holdings
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Open positions valued in USD · Average cost basis
          </p>
        </div>
        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {holdings.length} {holdings.length === 1 ? "coin" : "coins"}
        </span>
      </div>

      {holdings.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          You currently have no open holdings. Add a buy transaction to start tracking.
        </div>
      ) : (
        <>
          {/* Desktop Table */}
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                  <th className="px-5 py-3">Asset</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3 text-right">24h</th>
                  <th className="px-4 py-3 text-right">Holdings</th>
                  <th className="px-4 py-3 text-right">Avg Cost</th>
                  <th className="px-4 py-3 text-right">Current Value</th>
                  <th className="px-4 py-3 text-right">Unrealized P&amp;L</th>
                  <th className="px-4 py-3 text-right">Realized P&amp;L</th>
                  <th className="px-5 py-3 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                {holdings.map((h) => {
                  const is24hPos = (h.change24hPct ?? 0) >= 0;
                  const isUnrealPos = h.unrealizedPnl >= 0;
                  const isRealPos = h.realizedPnl >= 0;
                  return (
                    <tr
                      key={h.coinId}
                      className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          href={`/coins/${encodeURIComponent(h.coinId)}`}
                          className="group flex items-center gap-3"
                        >
                          <CoinAvatar src={h.coinImage} symbol={h.coinSymbol} />
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 group-hover:text-indigo-600 dark:text-white dark:group-hover:text-indigo-400">
                              {h.coinName}
                            </p>
                            <p className="text-xs uppercase text-slate-500 dark:text-slate-400">
                              {h.coinSymbol} · {h.allocationPct.toFixed(1)}%
                            </p>
                          </div>
                        </Link>
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right font-medium text-slate-900 dark:text-slate-100">
                        {formatUsd(h.currentPrice)}
                      </td>
                      <td
                        className={`tabular-nums px-4 py-3.5 text-right font-medium ${
                          h.change24hPct === null
                            ? "text-slate-400"
                            : is24hPos
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatPercent(h.change24hPct)}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right text-slate-700 dark:text-slate-300">
                        <span className="font-medium text-slate-900 dark:text-white">
                          {formatQuantity(h.quantity)}
                        </span>{" "}
                        <span className="text-xs uppercase text-slate-400">
                          {h.coinSymbol}
                        </span>
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right text-slate-700 dark:text-slate-300">
                        {formatUsd(h.avgCost)}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right font-semibold text-slate-900 dark:text-white">
                        {formatUsd(h.currentValue)}
                      </td>
                      <td className="tabular-nums px-4 py-3.5 text-right">
                        <p
                          className={`font-semibold ${
                            isUnrealPos
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                          }`}
                        >
                          {formatUsd(h.unrealizedPnl, true)}
                        </p>
                        <p
                          className={`text-xs ${
                            isUnrealPos
                              ? "text-emerald-600/80 dark:text-emerald-400/80"
                              : "text-rose-600/80 dark:text-rose-400/80"
                          }`}
                        >
                          {formatPercent(h.unrealizedPnlPct)}
                        </p>
                      </td>
                      <td
                        className={`tabular-nums px-4 py-3.5 text-right font-medium ${
                          h.realizedPnl === 0
                            ? "text-slate-500 dark:text-slate-400"
                            : isRealPos
                              ? "text-emerald-600 dark:text-emerald-400"
                              : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatUsd(h.realizedPnl, true)}
                      </td>
                      <td className="px-5 py-3.5 text-right">
                        <button
                          type="button"
                          onClick={() =>
                            onQuickAdd({
                              coinId: h.coinId,
                              coinSymbol: h.coinSymbol,
                              coinName: h.coinName,
                              coinImage: h.coinImage,
                              currentPrice: h.currentPrice,
                            })
                          }
                          title={`Add transaction for ${h.coinName}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition hover:border-indigo-300 hover:bg-indigo-50 hover:text-indigo-700 dark:border-slate-700 dark:text-slate-200 dark:hover:border-indigo-800 dark:hover:bg-indigo-950/60 dark:hover:text-indigo-300"
                        >
                          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Tx</span>
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Mobile Cards */}
          <div className="divide-y divide-slate-200 dark:divide-slate-800 md:hidden">
            {holdings.map((h) => {
              const is24hPos = (h.change24hPct ?? 0) >= 0;
              const isUnrealPos = h.unrealizedPnl >= 0;
              return (
                <div key={h.coinId} className="space-y-3 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/coins/${encodeURIComponent(h.coinId)}`}
                      className="flex min-w-0 items-center gap-2.5"
                    >
                      <CoinAvatar src={h.coinImage} symbol={h.coinSymbol} />
                      <div className="min-w-0">
                        <p className="truncate font-semibold text-slate-900 dark:text-white">
                          {h.coinName}
                        </p>
                        <p className="text-xs uppercase text-slate-500">
                          {h.coinSymbol} · {formatUsd(h.currentPrice)}
                        </p>
                      </div>
                    </Link>
                    <div className="tabular-nums text-right">
                      <p className="font-semibold text-slate-900 dark:text-white">
                        {formatUsd(h.currentValue)}
                      </p>
                      <p
                        className={`text-xs font-medium ${
                          is24hPos
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatPercent(h.change24hPct)} (24h)
                      </p>
                    </div>
                  </div>
                  <div className="tabular-nums grid grid-cols-3 gap-2 rounded-xl bg-slate-50 p-2.5 text-xs dark:bg-slate-950/60">
                    <div>
                      <p className="text-slate-500">Holdings</p>
                      <p className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                        {formatQuantity(h.quantity)} {h.coinSymbol.toUpperCase()}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-500">Avg Cost</p>
                      <p className="mt-0.5 font-medium text-slate-900 dark:text-slate-100">
                        {formatUsd(h.avgCost)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-slate-500">Unrealized</p>
                      <p
                        className={`mt-0.5 font-semibold ${
                          isUnrealPos
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-rose-600 dark:text-rose-400"
                        }`}
                      >
                        {formatUsd(h.unrealizedPnl, true)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
}
