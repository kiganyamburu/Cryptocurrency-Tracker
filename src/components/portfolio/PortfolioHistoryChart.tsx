"use client";

import { useMemo } from "react";
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";
import type { Portfolio7dHistory } from "@/lib/calculations/portfolio";
import { useTheme } from "@/contexts/ThemeContext";
import { formatCompactUsd, formatPercent, formatUsd } from "@/lib/format";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip
);

interface PortfolioHistoryChartProps {
  history: Portfolio7dHistory;
}

export function PortfolioHistoryChart({ history }: PortfolioHistoryChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const isPositive = history.changeUsd >= 0;

  const strokeColor = isPositive ? "#10b981" : "#f43f5e";
  const fillColor = isPositive
    ? isDark
      ? "rgba(16, 185, 129, 0.14)"
      : "rgba(16, 185, 129, 0.10)"
    : isDark
      ? "rgba(244, 63, 94, 0.14)"
      : "rgba(244, 63, 94, 0.10)";

  const data = useMemo(
    () => ({
      labels: history.points.map((p) => p.label),
      datasets: [
        {
          label: "Portfolio Value (USD)",
          data: history.points.map((p) => p.value),
          borderColor: strokeColor,
          backgroundColor: fillColor,
          borderWidth: 2,
          fill: true,
          tension: 0.25,
          pointRadius: 0,
          pointHoverRadius: 4,
          pointHoverBackgroundColor: strokeColor,
        },
      ],
    }),
    [history.points, strokeColor, fillColor]
  );

  const options = useMemo<ChartOptions<"line">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: {
        mode: "index",
        intersect: false,
      },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isDark ? "#1e293b" : "#0f172a",
          titleColor: "#f8fafc",
          bodyColor: "#e2e8f0",
          padding: 10,
          cornerRadius: 10,
          callbacks: {
            title: (items) => {
              const idx = items[0]?.dataIndex;
              if (idx === undefined || !history.points[idx]) return "";
              return new Date(history.points[idx].timestamp).toLocaleString("en-US", {
                month: "short",
                day: "numeric",
                hour: "numeric",
                minute: "2-digit",
              });
            },
            label: (ctx) => ` ${formatUsd(Number(ctx.parsed.y))}`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            maxTicksLimit: 7,
            color: isDark ? "#94a3b8" : "#64748b",
            font: { size: 11 },
          },
        },
        y: {
          grid: {
            color: isDark ? "rgba(148, 163, 184, 0.1)" : "rgba(148, 163, 184, 0.2)",
          },
          ticks: {
            maxTicksLimit: 5,
            color: isDark ? "#94a3b8" : "#64748b",
            font: { size: 11 },
            callback: (val) => formatCompactUsd(Number(val)),
          },
        },
      },
    }),
    [isDark, history.points]
  );

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            7-Day Value of Current Holdings
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Estimated hourly trajectory based on current quantities
          </p>
        </div>
        {history.points.length >= 2 && (
          <div className="tabular-nums text-right">
            <span
              className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                isPositive
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
              }`}
            >
              {formatUsd(history.changeUsd, true)} ({formatPercent(history.changePct)})
            </span>
          </div>
        )}
      </div>

      {history.points.length < 2 ? (
        <div className="flex h-56 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
          Sparkline history is unavailable for current holdings.
        </div>
      ) : (
        <div className="h-56 w-full">
          <Line data={data} options={options} />
        </div>
      )}
    </div>
  );
}
