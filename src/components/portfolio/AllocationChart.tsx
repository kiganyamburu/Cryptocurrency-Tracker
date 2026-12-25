"use client";

import { useMemo } from "react";
import { ArcElement, Chart as ChartJS, Legend, Tooltip, type ChartOptions } from "chart.js";
import { Doughnut } from "react-chartjs-2";
import type { AllocationSlice } from "@/lib/calculations/portfolio";
import { useTheme } from "@/contexts/ThemeContext";
import { formatUsd } from "@/lib/format";

ChartJS.register(ArcElement, Tooltip, Legend);

const PALETTE = [
  "#6366f1", // indigo
  "#10b981", // emerald
  "#f59e0b", // amber
  "#06b6d4", // cyan
  "#ec4899", // pink
  "#8b5cf6", // violet
  "#f97316", // orange
  "#64748b", // slate (Other)
];

interface AllocationChartProps {
  allocation: AllocationSlice[];
  totalValue: number;
}

export function AllocationChart({ allocation, totalValue }: AllocationChartProps) {
  const { theme } = useTheme();
  const isDark = theme === "dark";

  const slices = useMemo(() => {
    if (allocation.length <= 7) return allocation;
    const top = allocation.slice(0, 7);
    const rest = allocation.slice(7);
    const otherValue = rest.reduce((sum, s) => sum + s.value, 0);
    const otherPct = rest.reduce((sum, s) => sum + s.percentage, 0);
    return [
      ...top,
      {
        coinId: "other",
        coinSymbol: "OTHER",
        coinName: `Other (${rest.length})`,
        value: otherValue,
        percentage: otherPct,
      },
    ];
  }, [allocation]);

  const data = useMemo(
    () => ({
      labels: slices.map((s) => `${s.coinName} (${s.coinSymbol.toUpperCase()})`),
      datasets: [
        {
          data: slices.map((s) => Number(s.value.toFixed(2))),
          backgroundColor: slices.map((_, idx) => PALETTE[idx % PALETTE.length]),
          borderColor: isDark ? "#0f172a" : "#ffffff",
          borderWidth: 2,
          hoverOffset: 6,
        },
      ],
    }),
    [slices, isDark]
  );

  const options = useMemo<ChartOptions<"doughnut">>(
    () => ({
      responsive: true,
      maintainAspectRatio: false,
      cutout: "68%",
      plugins: {
        legend: { display: false },
        tooltip: {
          backgroundColor: isDark ? "#1e293b" : "#0f172a",
          titleColor: "#f8fafc",
          bodyColor: "#e2e8f0",
          padding: 10,
          cornerRadius: 10,
          callbacks: {
            label: (ctx) => {
              const slice = slices[ctx.dataIndex];
              if (!slice) return "";
              return ` ${formatUsd(slice.value)} (${slice.percentage.toFixed(1)}%)`;
            },
          },
        },
      },
    }),
    [isDark, slices]
  );

  return (
    <div className="flex flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Portfolio Allocation
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Share of current holdings by USD value
          </p>
        </div>
      </div>

      {slices.length === 0 ? (
        <div className="flex h-56 items-center justify-center text-sm text-slate-500 dark:text-slate-400">
          No active holdings to display.
        </div>
      ) : (
        <div className="grid grid-cols-1 items-center gap-5 sm:grid-cols-2">
          <div className="relative mx-auto h-52 w-52">
            <Doughnut data={data} options={options} />
            <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
                Total
              </span>
              <span className="tabular-nums mt-0.5 text-sm font-bold text-slate-900 dark:text-white">
                {formatUsd(totalValue)}
              </span>
            </div>
          </div>

          <ul className="space-y-2.5 text-sm">
            {slices.map((slice, idx) => (
              <li
                key={slice.coinId}
                className="flex items-center justify-between gap-2"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-full"
                    style={{ backgroundColor: PALETTE[idx % PALETTE.length] }}
                    aria-hidden="true"
                  />
                  <span className="truncate font-medium text-slate-800 dark:text-slate-200">
                    {slice.coinName}
                  </span>
                  <span className="text-xs uppercase text-slate-400">
                    {slice.coinSymbol}
                  </span>
                </div>
                <div className="tabular-nums shrink-0 text-right">
                  <span className="font-semibold text-slate-900 dark:text-white">
                    {slice.percentage.toFixed(1)}%
                  </span>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
