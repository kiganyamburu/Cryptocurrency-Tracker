"use client";

import { useMemo } from "react";
import {
  CategoryScale,
  Chart as ChartJS,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";
import type { IndicatorPoint } from "@/lib/calculations/indicators";
import { useTheme } from "@/contexts/ThemeContext";

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Tooltip,
  Legend
);

interface RsiChartProps {
  points: IndicatorPoint[];
  latestRsi14: number | null;
}

function getRsiStatus(rsi: number | null): {
  label: string;
  classes: string;
} {
  if (rsi === null) {
    return {
      label: "Unavailable",
      classes: "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400",
    };
  }
  if (rsi >= 70) {
    return {
      label: `${rsi.toFixed(1)} · Overbought (>70)`,
      classes: "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300",
    };
  }
  if (rsi <= 30) {
    return {
      label: `${rsi.toFixed(1)} · Oversold (<30)`,
      classes:
        "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300",
    };
  }
  return {
    label: `${rsi.toFixed(1)} · Neutral`,
    classes:
      "bg-indigo-50 text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300",
  };
}

export function RsiChart({ points, latestRsi14 }: RsiChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";
  const status = getRsiStatus(latestRsi14);

  const data = useMemo(
    () => ({
      labels: points.map((p) => p.dateLabel),
      datasets: [
        {
          label: "14-Day RSI",
          data: points.map((p) =>
            p.rsi14 !== null ? Number(p.rsi14.toFixed(2)) : null
          ),
          borderColor: "#06b6d4",
          backgroundColor: "transparent",
          borderWidth: 2,
          tension: 0.2,
          pointRadius: 0,
          pointHoverRadius: 4,
        },
        {
          label: "Overbought (70)",
          data: points.map(() => 70),
          borderColor: "rgba(244, 63, 94, 0.55)",
          borderWidth: 1,
          borderDash: [5, 5],
          pointRadius: 0,
          pointHoverRadius: 0,
        },
        {
          label: "Oversold (30)",
          data: points.map(() => 30),
          borderColor: "rgba(16, 185, 129, 0.55)",
          borderWidth: 1,
          borderDash: [5, 5],
          pointRadius: 0,
          pointHoverRadius: 0,
        },
      ],
    }),
    [points]
  );

  const options = useMemo<ChartOptions<"line">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: "index", intersect: false },
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isDark ? "#1e293b" : "#0f172a",
          titleColor: "#f8fafc",
          bodyColor: "#e2e8f0",
          padding: 10,
          cornerRadius: 10,
          filter: (item) => item.datasetIndex === 0,
          callbacks: {
            label: (ctx) =>
              ` 14D RSI: ${
                typeof ctx.parsed.y === "number" ? ctx.parsed.y.toFixed(1) : "—"
              }`,
          },
        },
      },
      scales: {
        x: {
          grid: { display: false },
          ticks: {
            maxTicksLimit: 8,
            color: isDark ? "#94a3b8" : "#64748b",
            font: { size: 11 },
          },
        },
        y: {
          min: 0,
          max: 100,
          grid: {
            color: isDark
              ? "rgba(148, 163, 184, 0.1)"
              : "rgba(148, 163, 184, 0.2)",
          },
          ticks: {
            stepSize: 20,
            color: isDark ? "#94a3b8" : "#64748b",
            font: { size: 11 },
          },
        },
      },
    }),
    [isDark]
  );

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              14-Day Relative Strength Index (RSI)
            </h2>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              Not financial advice
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
            Wilder smoothed daily RSI (warmed up with prior history) · Bands at 30 and 70
          </p>
        </div>

        <span
          className={`tabular-nums rounded-full px-3 py-1 text-xs font-semibold ${status.classes}`}
        >
          RSI: {status.label}
        </span>
      </div>

      {points.length === 0 ? (
        <div className="flex h-44 items-center justify-center text-sm text-slate-500">
          RSI data is unavailable.
        </div>
      ) : (
        <div className="h-44 w-full">
          <Line data={data} options={options} />
        </div>
      )}

      <p className="mt-3 text-[11px] text-slate-500 dark:text-slate-400">
        Technical indicators (7D SMA, 30D SMA, 14D RSI) are for informational
        purposes only and are <strong>not financial advice</strong>.
      </p>
    </div>
  );
}
