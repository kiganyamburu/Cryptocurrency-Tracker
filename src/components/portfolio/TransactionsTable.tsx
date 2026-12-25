"use client";

import { useMemo, useState } from "react";
import { Pencil, Trash2 } from "lucide-react";
import type { Transaction } from "@/lib/types";
import { formatQuantity, formatUsd } from "@/lib/format";

interface TransactionsTableProps {
  transactions: Transaction[];
  onEdit: (tx: Transaction) => void;
  onDelete: (tx: Transaction) => Promise<void>;
}

export function TransactionsTable({
  transactions,
  onEdit,
  onDelete,
}: TransactionsTableProps) {
  const [coinFilter, setCoinFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<"all" | "buy" | "sell">("all");
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const uniqueCoins = useMemo(() => {
    const map = new Map<string, { id: string; name: string; symbol: string }>();
    for (const tx of transactions) {
      if (!map.has(tx.coinId)) {
        map.set(tx.coinId, {
          id: tx.coinId,
          name: tx.coinName,
          symbol: tx.coinSymbol,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [transactions]);

  const filtered = useMemo(() => {
    return transactions.filter((tx) => {
      if (coinFilter !== "all" && tx.coinId !== coinFilter) return false;
      if (typeFilter !== "all" && tx.type !== typeFilter) return false;
      return true;
    });
  }, [transactions, coinFilter, typeFilter]);

  const handleConfirmDelete = async (tx: Transaction) => {
    setDeletingId(tx.id);
    try {
      await onDelete(tx);
      setConfirmingId(null);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex flex-col gap-3 border-b border-slate-200 px-5 py-4 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800">
        <div>
          <h2 className="text-base font-semibold text-slate-900 dark:text-white">
            Transaction History
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {filtered.length} of {transactions.length}{" "}
            {transactions.length === 1 ? "transaction" : "transactions"}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter transactions by coin"
            value={coinFilter}
            onChange={(e) => setCoinFilter(e.target.value)}
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">All coins</option>
            {uniqueCoins.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name} ({c.symbol.toUpperCase()})
              </option>
            ))}
          </select>

          <select
            aria-label="Filter transactions by type"
            value={typeFilter}
            onChange={(e) =>
              setTypeFilter(e.target.value as "all" | "buy" | "sell")
            }
            className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-200"
          >
            <option value="all">Buy &amp; Sell</option>
            <option value="buy">Buys only</option>
            <option value="sell">Sells only</option>
          </select>
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
          No transactions match your filter.
        </div>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
                <th className="px-5 py-3">Date</th>
                <th className="px-4 py-3">Coin</th>
                <th className="px-4 py-3">Type</th>
                <th className="px-4 py-3 text-right">Quantity</th>
                <th className="px-4 py-3 text-right">Price (USD)</th>
                <th className="px-4 py-3 text-right">Total (USD)</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filtered.map((tx) => {
                const total = tx.quantity * tx.priceUsd;
                const formattedDate = new Date(tx.date).toLocaleDateString(
                  "en-US",
                  {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  }
                );
                const isConfirming = confirmingId === tx.id;
                const isDeleting = deletingId === tx.id;

                return (
                  <tr
                    key={tx.id}
                    className="transition hover:bg-slate-50/80 dark:hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap px-5 py-3 text-slate-600 dark:text-slate-300">
                      {formattedDate}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-slate-900 dark:text-white">
                        {tx.coinName}
                      </span>{" "}
                      <span className="text-xs uppercase text-slate-400">
                        {tx.coinSymbol}
                      </span>
                      {tx.notes && (
                        <p className="mt-0.5 max-w-xs truncate text-xs text-slate-500 dark:text-slate-400">
                          {tx.notes}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <span
                        className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-semibold uppercase ${
                          tx.type === "buy"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                        }`}
                      >
                        {tx.type}
                      </span>
                    </td>
                    <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right text-slate-800 dark:text-slate-200">
                      {formatQuantity(tx.quantity)}
                    </td>
                    <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right text-slate-700 dark:text-slate-300">
                      {formatUsd(tx.priceUsd)}
                    </td>
                    <td className="tabular-nums whitespace-nowrap px-4 py-3 text-right font-semibold text-slate-900 dark:text-white">
                      {formatUsd(total)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-right">
                      {isConfirming ? (
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => handleConfirmDelete(tx)}
                            className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-500 disabled:opacity-50"
                          >
                            {isDeleting ? "Deleting..." : "Confirm"}
                          </button>
                          <button
                            type="button"
                            disabled={isDeleting}
                            onClick={() => setConfirmingId(null)}
                            className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-medium text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => onEdit(tx)}
                            aria-label={`Edit ${tx.coinName} transaction`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-indigo-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-indigo-400"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmingId(tx.id)}
                            aria-label={`Delete ${tx.coinName} transaction`}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/60 dark:hover:text-rose-400"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
