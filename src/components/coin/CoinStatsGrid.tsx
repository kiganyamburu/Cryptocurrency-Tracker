"use client";

import type { CoinMarket } from "@/lib/types";
import { formatCompactUsd, formatQuantity, formatUsd } from "@/lib/format";

interface CoinStatsGridProps {
  coin: CoinMarket | null;
}

export function CoinStatsGrid({ coin }: CoinStatsGridProps) {
  if (!coin) return null;

  const stats = [
    { label: "Market Cap", value: formatCompactUsd(coin.market_cap) },
    { label: "24h Trading Volume", value: formatCompactUsd(coin.total_volume) },
    {
      label: "24h Low / High",
      value:
        coin.low_24h !== null && coin.high_24h !== null
          ? `${formatUsd(coin.low_24h)} / ${formatUsd(coin.high_24h)}`
          : "—",
    },
    {
      label: "Circulating Supply",
      value:
        coin.circulating_supply !== null
          ? `${formatQuantity(coin.circulating_supply)} ${coin.symbol.toUpperCase()}`
          : "—",
    },
    { label: "All-Time High", value: formatUsd(coin.ath) },
    { label: "All-Time Low", value: formatUsd(coin.atl) },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {stats.map((stat) => (
        <div
          key={stat.label}
          className="rounded-2xl border border-slate-200 bg-white p-4 shadow-2xs dark:border-slate-800 dark:bg-slate-900"
        >
          <p className="text-xs font-medium uppercase tracking-wider text-slate-500 dark:text-slate-400">
            {stat.label}
          </p>
          <p className="tabular-nums mt-1.5 text-base font-semibold text-slate-900 dark:text-white">
            {stat.value}
          </p>
        </div>
      ))}
    </div>
  );
}
