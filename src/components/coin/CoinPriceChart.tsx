"use client";

import { useMemo, useState } from "react";
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartDataset,
  type ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";
import type { IndicatorPoint } from "@/lib/calculations/indicators";
import { useTheme } from "@/contexts/ThemeContext";
import { formatCompactUsd, formatPercent, formatUsd } from "@/lib/format";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend
);

interface CoinPriceChartProps {
  points: IndicatorPoint[];
  windowDays: 7 | 30 | 90;
  onWindowChange: (days: 7 | 30 | 90) => void;
  periodChangeUsd: number;
  periodChangePct: number;
  latestSma7: number | null;
  latestSma30: number | null;
  switching?: boolean;
}

export function CoinPriceChart({
  points,
  windowDays,
  onWindowChange,
  periodChangeUsd,
  periodChangePct,
  latestSma7,
  latestSma30,
  switching = false,
}: CoinPriceChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const [showSma7, setShowSma7] = useState(true);
  const [showSma30, setShowSma30] = useState(true);

  const isPositive = periodChangeUsd >= 0;
  const priceColor = "#6366f1";

  const data = useMemo(() => {
    const datasets: ChartDataset<"line", (number | null)[]>[] = [
      {
        label: "Price (USD)",
        data: points.map((p) => p.price),
        borderColor: priceColor,
        backgroundColor: isDark
          ? "rgba(99, 102, 241, 0.14)"
          : "rgba(99, 102, 241, 0.08)",
        borderWidth: 2.25,
        fill: true,
        tension: 0.2,
        pointRadius: windowDays === 7 ? 3 : 0,
        pointHoverRadius: 4,
      },
    ];

    if (showSma7) {
      datasets.push({
        label: "7D SMA",
        data: points.map((p) => p.sma7),
        borderColor: "#f59e0b",
        backgroundColor: "transparent",
        borderWidth: 1.75,
        borderDash: [4, 3],
        fill: false,
        tension: 0.2,
        pointRadius: 0,
        pointHoverRadius: 3,
      });
    }

    if (showSma30) {
      datasets.push({
        label: "30D SMA",
        data: points.map((p) => p.sma30),
        borderColor: "#ec4899",
        backgroundColor: "transparent",
        borderWidth: 1.75,
        fill: false,
        tension: 0.2,
        pointRadius: 0,
        pointHoverRadius: 3,
      });
    }

    return {
      labels: points.map((p) => p.dateLabel),
      datasets,
    };
  }, [points, showSma7, showSma30, isDark, windowDays]);

  const options = useMemo<ChartOptions<"line">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: {
          display: true,
          position: "top",
          align: "end",
          labels: {
            color: isDark ? "#cbd5e1" : "#334155",
            boxWidth: 12,
            boxHeight: 2,
            font: { size: 11 },
          },
        },
        tooltip: {
          backgroundColor: isDark ? "#1e293b" : "#0f172a",
          titleColor: "#f8fafc",
          bodyColor: "#e2e8f0",
          padding: 10,
          cornerRadius: 10,
          callbacks: {
            label: (ctx) =>
              ` ${ctx.dataset.label}: ${formatUsd(
                typeof ctx.parsed.y === "number" ? ctx.parsed.y : null
              )}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            maxTicksLimit: windowDays === 7 ? 7 : 8,
            color: isDark ? "#94a3b8" : "#64748b",
            font: { size: 11 },
          },
        },
        y: {
          grid: {
            color: isDark
              ? "rgba(148, 163, 184, 0.1)"
              : "rgba(148, 163, 184, 0.2)",
          },
          ticks: {
            maxTicksLimit: 6,
            color: isDark ? "#94a3b8" : "#64748b",
            font: { size: 11 },
            callback: (val) => {
              const num = Number(val);
              return Math.abs(num) >= 1000 ? formatCompactUsd(num) : formatUsd(num);
            },
          },
        },
      },
    }),
    [isDark, windowDays]
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Price &amp; Moving Averages
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Not financial advice
            </span>
          </div>
          <div className="tabular-nums mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <span
              className={`font-semibold ${
                isPositive
                  ? "text-emerald-600 dark:text-emerald-400"
                  : "text-rose-600 dark:text-rose-400"
              }`}
            >
              {windowDays}D: {formatUsd(periodChangeUsd, true)} (
              {formatPercent(periodChangePct)})
            </span>
            <span>7D SMA: {formatUsd(latestSma7)}</span>
            <span>30D SMA: {formatUsd(latestSma30)}</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {/* Indicator toggles */}
          <button
            type="button"
            onClick={() => setShowSma7((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              showSma7
                ? "border-amber-400 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-300"
                : "border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400"
            }`}
          >
            7D MA
          </button>
          <button
            type="button"
            onClick={() => setShowSma30((v) => !v)}
            className={`rounded-lg border px-2.5 py-1 text-xs font-medium transition ${
              showSma30
                ? "border-pink-400 bg-pink-50 text-pink-800 dark:border-pink-600 dark:bg-pink-950/50 dark:text-pink-300"
                : "border-slate-200 text-slate-500 dark:border-slate-700 dark:text-slate-400"
            }`}
          >
            30D MA
          </button>

          {/* Timeframe buttons */}
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-0.5 dark:border-slate-700 dark:bg-slate-950">
            {([7, 30, 90] as const).map((days) => (
              <button
                key={days}
                type="button"
                disabled={switching}
                onClick={() => onWindowChange(days)}
                className={`rounded-lg px-2.5 py-1 text-xs font-semibold transition ${
                  windowDays === days
                    ? "bg-indigo-600 text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-white"
                }`}
              >
                {days}D
              </button>
            ))}
          </div>
        </div>
      </div>

      {points.length === 0 ? (
        <div className="flex h-72 items-center justify-center text-sm text-slate-500">
          Historical chart data is unavailable for this coin.
        </div>
      ) : (
        <div className={`h-72 w-full transition-opacity ${switching ? "opacity-60" : ""}`}>
          <Line data={data} options={options} />
        </div>
      )}
    </div>
  );
}
