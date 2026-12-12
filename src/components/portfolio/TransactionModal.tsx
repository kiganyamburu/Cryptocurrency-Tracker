"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Image from "next/image";
import { Loader2, Search, X } from "lucide-react";
import type { CoinMarket, Transaction, TransactionType } from "@/lib/types";
import { useAuth } from "@/contexts/AuthContext";
import { transactionInputSchema } from "@/lib/validation/schemas";
import {
  calculateCoinPosition,
  validateTransactionsForCoin,
} from "@/lib/calculations/portfolio";
import { formatQuantity, formatUsd } from "@/lib/format";
import { StatusBanner } from "@/components/ui/StatusBanner";

interface SelectedCoin {
  id: string;
  symbol: string;
  name: string;
  image: string;
  current_price?: number;
}

interface TransactionModalProps {
  onClose: () => void;
  onSaved: () => Promise<void>;
  editingTransaction: Transaction | null;
  initialCoin?: SelectedCoin | null;
  topCoins: CoinMarket[];
  allTransactions: Transaction[];
}

function toDatetimeLocalValue(iso?: string): string {
  const dt = iso ? new Date(iso) : new Date();
  const offset = dt.getTimezoneOffset();
  const local = new Date(dt.getTime() - offset * 60 * 1000);
  return local.toISOString().slice(0, 16);
}

export function TransactionModal({
  onClose,
  onSaved,
  editingTransaction,
  initialCoin,
  topCoins,
  allTransactions,
}: TransactionModalProps) {
  const { authFetch } = useAuth();

  const [selectedCoin, setSelectedCoin] = useState<SelectedCoin | null>(() => {
    if (editingTransaction) {
      return {
        id: editingTransaction.coinId,
        symbol: editingTransaction.coinSymbol,
        name: editingTransaction.coinName,
        image: editingTransaction.coinImage,
      };
    }
    return initialCoin ?? null;
  });
  const [searchQuery, setSearchQuery] = useState("");
  const [remoteResults, setRemoteResults] = useState<SelectedCoin[] | null>(null);
  const [searchingRemote, setSearchingRemote] = useState(false);

  const [type, setType] = useState<TransactionType>(
    () => editingTransaction?.type ?? "buy"
  );
  const [quantityStr, setQuantityStr] = useState(() =>
    editingTransaction ? String(editingTransaction.quantity) : ""
  );
  const [priceStr, setPriceStr] = useState(() => {
    if (editingTransaction) return String(editingTransaction.priceUsd);
    if (initialCoin?.current_price && initialCoin.current_price > 0) {
      return String(initialCoin.current_price);
    }
    return "";
  });
  const [dateStr, setDateStr] = useState(() =>
    toDatetimeLocalValue(editingTransaction?.date)
  );
  const [notes, setNotes] = useState(() => editingTransaction?.notes ?? "");

  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [onClose]);

  // Local search over cached Top 250 (0 CoinGecko calls)
  const localMatches = useMemo<SelectedCoin[]>(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = q
      ? topCoins.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.symbol.toLowerCase().includes(q) ||
            c.id.toLowerCase().includes(q)
        )
      : topCoins.slice(0, 12);

    return list.slice(0, 20).map((c) => ({
      id: c.id,
      symbol: c.symbol,
      name: c.name,
      image: c.image,
      current_price: c.current_price,
    }));
  }, [topCoins, searchQuery]);

  // Compute current held quantity for selected coin (excluding the tx being edited)
  const currentHeldQty = useMemo(() => {
    if (!selectedCoin) return 0;
    const coinTxs = allTransactions.filter(
      (t) => t.coinId === selectedCoin.id && t.id !== editingTransaction?.id
    );
    if (coinTxs.length === 0) return 0;
    return calculateCoinPosition(coinTxs).quantity;
  }, [selectedCoin, allTransactions, editingTransaction]);

  const handleRemoteSearch = async () => {
    const q = searchQuery.trim();
    if (!q) return;
    setSearchingRemote(true);
    try {
      const res = await authFetch(
        `/api/coins/search?q=${encodeURIComponent(q)}&remote=true`
      );
      const data = await res.json();
      if (res.ok && Array.isArray(data.results)) {
        setRemoteResults(data.results);
      }
    } finally {
      setSearchingRemote(false);
    }
  };

  const handleSelectCoin = (coin: SelectedCoin) => {
    setSelectedCoin(coin);
    setSearchQuery("");
    setRemoteResults(null);
    if (!editingTransaction && coin.current_price && coin.current_price > 0) {
      setPriceStr(String(coin.current_price));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFieldErrors({});
    setSubmitError(null);

    if (!selectedCoin) {
      setFieldErrors({ coinId: "Please search and select a coin." });
      return;
    }

    const quantity = Number(quantityStr);
    const priceUsd = Number(priceStr);
    const isoDate = dateStr ? new Date(dateStr).toISOString() : "";

    const payload = {
      coinId: selectedCoin.id,
      coinSymbol: selectedCoin.symbol,
      coinName: selectedCoin.name,
      coinImage: selectedCoin.image,
      type,
      quantity,
      priceUsd,
      date: isoDate,
      notes: notes.trim() || undefined,
    };

    const parsed = transactionInputSchema.safeParse(payload);
    if (!parsed.success) {
      const errors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] ?? "form");
        if (!errors[key]) errors[key] = issue.message;
      }
      setFieldErrors(errors);
      return;
    }

    // Client-side chronological oversell validation (mirrors server validation)
    const coinTxs = allTransactions.filter(
      (t) => t.coinId === selectedCoin.id && t.id !== editingTransaction?.id
    );
    const simCheck = validateTransactionsForCoin([
      ...coinTxs,
      {
        id: editingTransaction?.id ?? "new-tx",
        coinId: parsed.data.coinId,
        coinSymbol: parsed.data.coinSymbol,
        coinName: parsed.data.coinName,
        type: parsed.data.type,
        quantity: parsed.data.quantity,
        priceUsd: parsed.data.priceUsd,
        date: parsed.data.date,
        createdAt: editingTransaction?.createdAt ?? new Date().toISOString(),
      },
    ]);

    if (!simCheck.valid) {
      setSubmitError(
        simCheck.error || "Cannot sell more than held at that date."
      );
      return;
    }

    setSubmitting(true);
    try {
      const url = editingTransaction
        ? `/api/portfolio/transactions/${encodeURIComponent(editingTransaction.id)}`
        : "/api/portfolio/transactions";
      const method = editingTransaction ? "PATCH" : "POST";

      const res = await authFetch(url, {
        method,
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) {
        setSubmitError(json.error || "Failed to save transaction.");
        return;
      }

      await onSaved();
      onClose();
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : "Network error while saving."
      );
    } finally {
      setSubmitting(false);
    }
  };

  const displayedResults = remoteResults ?? localMatches;
  const previewTotal =
    Number(quantityStr) > 0 && Number(priceStr) > 0
      ? Number(quantityStr) * Number(priceStr)
      : 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
    >
      <div
        className="fixed inset-0 bg-slate-950/60 backdrop-blur-xs"
        onClick={onClose}
      />
      <div className="relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between">
          <h2
            id="tx-modal-title"
            className="text-lg font-bold text-slate-900 dark:text-white"
          >
            {editingTransaction ? "Edit Transaction" : "Add Transaction"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-white"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {submitError && (
          <StatusBanner variant="error" className="mt-4">
            {submitError}
          </StatusBanner>
        )}

        <form onSubmit={handleSubmit} noValidate className="mt-5 space-y-4">
          {/* Coin selector */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Coin
            </label>
            {selectedCoin ? (
              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 dark:border-slate-700 dark:bg-slate-950">
                <div className="flex items-center gap-2.5">
                  {selectedCoin.image ? (
                    <Image
                      src={selectedCoin.image}
                      alt={selectedCoin.symbol}
                      width={24}
                      height={24}
                      unoptimized
                      className="h-6 w-6 rounded-full object-cover"
                    />
                  ) : (
                    <div className="flex h-6 w-6 items-center justify-center rounded-full bg-indigo-100 text-[10px] font-bold uppercase text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                      {selectedCoin.symbol.slice(0, 3)}
                    </div>
                  )}
                  <span className="text-sm font-semibold text-slate-900 dark:text-white">
                    {selectedCoin.name}
                  </span>
                  <span className="text-xs uppercase text-slate-400">
                    {selectedCoin.symbol}
                  </span>
                </div>
                {!editingTransaction && (
                  <button
                    type="button"
                    onClick={() => setSelectedCoin(null)}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                  >
                    Change
                  </button>
                )}
              </div>
            ) : (
              <div className="space-y-2">
                <div className="relative">
                  <Search
                    className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => {
                      setSearchQuery(e.target.value);
                      setRemoteResults(null);
                    }}
                    placeholder="Search top 250 coins (e.g. Bitcoin, ETH, SOL)..."
                    className="w-full rounded-xl border border-slate-300 bg-white py-2.5 pr-3 pl-9 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
                  />
                </div>
                <div className="max-h-44 overflow-y-auto rounded-xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950">
                  {displayedResults.length === 0 ? (
                    <div className="p-3 text-center text-xs text-slate-500">
                      No match in top 250.
                    </div>
                  ) : (
                    displayedResults.map((coin) => (
                      <button
                        key={coin.id}
                        type="button"
                        onClick={() => handleSelectCoin(coin)}
                        className="flex w-full items-center justify-between px-3 py-2 text-left text-sm transition hover:bg-slate-100 dark:hover:bg-slate-800"
                      >
                        <div className="flex min-w-0 items-center gap-2.5">
                          {coin.image ? (
                            <Image
                              src={coin.image}
                              alt={coin.symbol}
                              width={22}
                              height={22}
                              unoptimized
                              className="h-5.5 w-5.5 rounded-full object-cover"
                            />
                          ) : (
                            <div className="h-5.5 w-5.5 rounded-full bg-slate-200 dark:bg-slate-700" />
                          )}
                          <span className="truncate font-medium text-slate-900 dark:text-slate-100">
                            {coin.name}
                          </span>
                          <span className="text-xs uppercase text-slate-400">
                            {coin.symbol}
                          </span>
                        </div>
                        {coin.current_price !== undefined && (
                          <span className="tabular-nums text-xs text-slate-500 dark:text-slate-400">
                            {formatUsd(coin.current_price)}
                          </span>
                        )}
                      </button>
                    ))
                  )}
                </div>
                {searchQuery.trim().length >= 2 && (
                  <button
                    type="button"
                    onClick={handleRemoteSearch}
                    disabled={searchingRemote}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 hover:text-indigo-500 disabled:opacity-50 dark:text-indigo-400"
                  >
                    {searchingRemote && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                    )}
                    <span>
                      Can&apos;t find it? Search all CoinGecko coins for &ldquo;
                      {searchQuery.trim()}&rdquo;
                    </span>
                  </button>
                )}
              </div>
            )}
            {fieldErrors.coinId && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.coinId}
              </p>
            )}
          </div>

          {/* Buy / Sell toggle */}
          <div>
            <span className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300">
              Transaction Type
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setType("buy")}
                className={`rounded-xl border py-2 text-sm font-semibold transition ${
                  type === "buy"
                    ? "border-emerald-500 bg-emerald-50 text-emerald-700 dark:border-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400"
                }`}
              >
                Buy
              </button>
              <button
                type="button"
                onClick={() => setType("sell")}
                className={`rounded-xl border py-2 text-sm font-semibold transition ${
                  type === "sell"
                    ? "border-rose-500 bg-rose-50 text-rose-700 dark:border-rose-600 dark:bg-rose-950/60 dark:text-rose-300"
                    : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-950 dark:text-slate-400"
                }`}
              >
                Sell
              </button>
            </div>
          </div>

          {/* Quantity + Price */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="tx-qty"
                  className="text-sm font-medium text-slate-700 dark:text-slate-300"
                >
                  Quantity
                </label>
                {type === "sell" && selectedCoin && (
                  <button
                    type="button"
                    onClick={() => setQuantityStr(String(currentHeldQty))}
                    className="text-xs font-medium text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
                  >
                    Max: {formatQuantity(currentHeldQty)}
                  </button>
                )}
              </div>
              <input
                id="tx-qty"
                type="number"
                step="any"
                min="0"
                value={quantityStr}
                onChange={(e) => setQuantityStr(e.target.value)}
                placeholder="0.00"
                className="tabular-nums w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              {fieldErrors.quantity && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.quantity}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="tx-price"
                className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
              >
                Price per Coin (USD)
              </label>
              <input
                id="tx-price"
                type="number"
                step="any"
                min="0"
                value={priceStr}
                onChange={(e) => setPriceStr(e.target.value)}
                placeholder="0.00"
                className="tabular-nums w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
              />
              {fieldErrors.priceUsd && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  {fieldErrors.priceUsd}
                </p>
              )}
            </div>
          </div>

          {/* Total Preview */}
          <div className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-sm dark:bg-slate-950">
            <span className="text-slate-500 dark:text-slate-400">Total Value</span>
            <span className="tabular-nums font-bold text-slate-900 dark:text-white">
              {formatUsd(previewTotal)}
            </span>
          </div>

          {/* Date */}
          <div>
            <label
              htmlFor="tx-date"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Date &amp; Time
            </label>
            <input
              id="tx-date"
              type="datetime-local"
              value={dateStr}
              onChange={(e) => setDateStr(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
            {fieldErrors.date && (
              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                {fieldErrors.date}
              </p>
            )}
          </div>

          {/* Notes */}
          <div>
            <label
              htmlFor="tx-notes"
              className="mb-1.5 block text-sm font-medium text-slate-700 dark:text-slate-300"
            >
              Notes <span className="text-xs font-normal text-slate-400">(optional)</span>
            </label>
            <input
              id="tx-notes"
              type="text"
              maxLength={300}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Monthly DCA buy"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20 focus:outline-none dark:border-slate-700 dark:bg-slate-950 dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500 disabled:opacity-50"
            >
              {submitting && (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              )}
              <span>
                {editingTransaction ? "Save Changes" : "Add Transaction"}
              </span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
