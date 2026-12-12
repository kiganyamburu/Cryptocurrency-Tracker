"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  Check,
  Pencil,
  RotateCcw,
  Trash2,
  X,
} from "lucide-react";
import type { AlertCondition, CoinMarket, PriceAlert } from "@/lib/types";
import { formatPercent, formatRelativeTime, formatUsd } from "@/lib/format";
import { EmptyState } from "@/components/ui/EmptyState";

interface AlertListProps {
  alerts: PriceAlert[];
  marketsById: Record<string, CoinMarket>;
  busyId: string | null;
  onRearm: (id: string) => Promise<void>;
  onUpdate: (
    id: string,
    payload: { condition: AlertCondition; targetPrice: number; rearm?: boolean }
  ) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function AlertList({
  alerts,
  marketsById,
  busyId,
  onRearm,
  onUpdate,
  onDelete,
}: AlertListProps) {
  const [filter, setFilter] = useState<"all" | "active" | "triggered">("all");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editCondition, setEditCondition] = useState<AlertCondition>("above");
  const [editPrice, setEditPrice] = useState("");
  const [editError, setEditError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filter === "all") return alerts;
    return alerts.filter((a) => a.status === filter);
  }, [alerts, filter]);

  const activeCount = alerts.filter((a) => a.status === "active").length;
  const triggeredCount = alerts.filter((a) => a.status === "triggered").length;

  const startEdit = (alert: PriceAlert) => {
    setEditingId(alert.id);
    setEditCondition(alert.condition);
    setEditPrice(String(alert.targetPrice));
    setEditError(null);
  };

  const saveEdit = async (alert: PriceAlert) => {
    const num = Number(editPrice);
    if (!Number.isFinite(num) || num <= 0) {
      setEditError("Enter a target price greater than 0.");
      return;
    }
    setEditError(null);
    await onUpdate(alert.id, {
      condition: editCondition,
      targetPrice: num,
      rearm: alert.status === "triggered",
    });
    setEditingId(null);
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Your Price Alerts
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {activeCount} active · {triggeredCount} triggered
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { key: "all", label: `All (${alerts.length})` },
              { key: "active", label: `Active (${activeCount})` },
              { key: "triggered", label: `Triggered (${triggeredCount})` },
            ] as const
          ).map(({ key, label }) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                filter === key
                  ? "bg-indigo-600 text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200/70 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="p-6">
          <EmptyState
            icon={<Bell className="h-5 w-5" />}
            title={
              alerts.length === 0
                ? "No price alerts yet"
                : `No ${filter} alerts`
            }
            description={
              alerts.length === 0
                ? "Create your first alert using the form to get notified when a coin crosses your target USD price."
                : "Switch filters or create a new price alert."
            }
          />
        </div>
      ) : (
        <ul className="divide-y divide-slate-200 dark:divide-slate-800">
          {filtered.map((alert) => {
            const market = marketsById[alert.coinId];
            const currentPrice = market?.current_price ?? null;
            const distancePct =
              currentPrice && currentPrice > 0
                ? ((alert.targetPrice - currentPrice) / currentPrice) * 100
                : null;
            const isBusy = busyId === alert.id;
            const isEditing = editingId === alert.id;

            return (
              <li
                key={alert.id}
                className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-start gap-3">
                  {alert.coinImage ? (
                    <Image
                      src={alert.coinImage}
                      alt={alert.coinSymbol}
                      width={36}
                      height={36}
                      unoptimized
                      className="mt-0.5 h-9 w-9 shrink-0 rounded-full bg-slate-100 object-cover dark:bg-slate-800"
                    />
                  ) : (
                    <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-indigo-100 text-xs font-bold uppercase text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {alert.coinSymbol.slice(0, 3)}
                    </div>
                  )}

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/coins/${encodeURIComponent(alert.coinId)}`}
                        className="font-semibold text-slate-900 hover:text-indigo-600 dark:text-white dark:hover:text-indigo-400"
                      >
                        {alert.coinName}
                      </Link>
                      <span className="text-xs uppercase text-slate-400">
                        {alert.coinSymbol}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full px-2 py-0.5 text-[11px] font-semibold ${
                          alert.status === "active"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-amber-50 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300"
                        }`}
                      >
                        {alert.status === "active" ? "Active" : "Triggered"}
                      </span>
                    </div>

                    {isEditing ? (
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <select
                          aria-label="Edit condition"
                          value={editCondition}
                          onChange={(e) =>
                            setEditCondition(e.target.value as AlertCondition)
                          }
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        >
                          <option value="above">Above</option>
                          <option value="below">Below</option>
                        </select>
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={editPrice}
                          onChange={(e) => setEditPrice(e.target.value)}
                          aria-label="Edit target price"
                          className="tabular-nums w-32 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                        />
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void saveEdit(alert)}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-indigo-500 disabled:opacity-50"
                        >
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2 py-1.5 text-xs text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
                        >
                          <X className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        {editError && (
                          <p className="w-full text-xs text-rose-600 dark:text-rose-400">
                            {editError}
                          </p>
                        )}
                      </div>
                    ) : (
                      <div className="tabular-nums mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-900 dark:text-slate-100">
                          {alert.condition === "above" ? (
                            <ArrowUpRight className="h-3.5 w-3.5 text-emerald-500" />
                          ) : (
                            <ArrowDownRight className="h-3.5 w-3.5 text-rose-500" />
                          )}
                          {alert.condition === "above" ? "Above" : "Below"}{" "}
                          {formatUsd(alert.targetPrice)}
                        </span>
                        {currentPrice !== null && (
                          <span className="text-slate-500 dark:text-slate-400">
                            Now {formatUsd(currentPrice)}
                            {distancePct !== null &&
                              ` (${formatPercent(distancePct)} to target)`}
                          </span>
                        )}
                      </div>
                    )}

                    {alert.status === "triggered" && alert.triggeredAt && (
                      <p className="tabular-nums mt-1 text-xs text-amber-700 dark:text-amber-300">
                        Triggered at {formatUsd(alert.triggeredPrice)} ·{" "}
                        {formatRelativeTime(alert.triggeredAt)}
                      </p>
                    )}
                  </div>
                </div>

                {/* Actions */}
                <div className="flex shrink-0 items-center gap-1.5">
                  {alert.status === "triggered" && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void onRearm(alert.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100 disabled:opacity-50 dark:border-indigo-900 dark:bg-indigo-950/60 dark:text-indigo-300 dark:hover:bg-indigo-950"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Re-arm</span>
                    </button>
                  )}

                  {!isEditing && (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => startEdit(alert)}
                      aria-label={`Edit ${alert.coinName} alert`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                    >
                      <Pencil className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => void onDelete(alert.id)}
                    aria-label={`Delete ${alert.coinName} alert`}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
