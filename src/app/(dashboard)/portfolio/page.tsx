"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { PieChart, Plus, RefreshCw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { CoinMarket, Transaction } from "@/lib/types";
import {
  calculatePortfolio,
  calculatePortfolio7dHistory,
} from "@/lib/calculations/portfolio";
import { formatRelativeTime } from "@/lib/format";
import { PageLoadingSkeleton } from "@/components/ui/Skeleton";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { StaleDataBanner } from "@/components/ui/StaleDataBanner";
import { EmptyState } from "@/components/ui/EmptyState";
import { SummaryCards } from "@/components/portfolio/SummaryCards";
import { AllocationChart } from "@/components/portfolio/AllocationChart";
import { PortfolioHistoryChart } from "@/components/portfolio/PortfolioHistoryChart";
import { HoldingsTable } from "@/components/portfolio/HoldingsTable";
import { TransactionsTable } from "@/components/portfolio/TransactionsTable";
import { TransactionModal } from "@/components/portfolio/TransactionModal";

export default function PortfolioPage() {
  const { authFetch } = useAuth();

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [topCoins, setTopCoins] = useState<CoinMarket[]>([]);
  const [marketsById, setMarketsById] = useState<Record<string, CoinMarket>>({});
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [lastUpdatedMs, setLastUpdatedMs] = useState<number>(0);
  const [stale, setStale] = useState(false);
  const [staleError, setStaleError] = useState<string | undefined>(undefined);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [prefilledCoin, setPrefilledCoin] = useState<{
    id: string;
    symbol: string;
    name: string;
    image: string;
    current_price?: number;
  } | null>(null);

  const fetchPortfolioPayload = useCallback(async () => {
    const txRes = await authFetch("/api/portfolio/transactions");
    const txJson = await txRes.json();
    if (!txRes.ok) {
      throw new Error(txJson.error || "Failed to load transactions.");
    }
    const loadedTxs: Transaction[] = Array.isArray(txJson.transactions)
      ? txJson.transactions
      : [];

    const heldCoinIds = Array.from(new Set(loadedTxs.map((t) => t.coinId)));
    const query =
      heldCoinIds.length > 0
        ? `?extraIds=${encodeURIComponent(heldCoinIds.join(","))}`
        : "";
    const mktRes = await authFetch(`/api/coins/markets${query}`);
    const mktJson = await mktRes.json();
    if (!mktRes.ok) {
      throw new Error(mktJson.error || "Failed to load market prices.");
    }

    const allMarketCoins: CoinMarket[] = Array.isArray(mktJson.coins)
      ? mktJson.coins
      : [];
    const top250List: CoinMarket[] = Array.isArray(mktJson.top250)
      ? mktJson.top250
      : allMarketCoins;

    const map: Record<string, CoinMarket> = {};
    for (const coin of allMarketCoins) {
      map[coin.id] = coin;
    }

    const parsedTs = mktJson.lastUpdated ? Date.parse(mktJson.lastUpdated) : NaN;
    return {
      loadedTxs,
      top250List,
      map,
      lastUpdated: (mktJson.lastUpdated as string | null) ?? null,
      lastUpdatedMs: Number.isNaN(parsedTs) ? Date.now() : parsedTs,
      stale: Boolean(mktJson.stale),
      staleError: mktJson.error as string | undefined,
    };
  }, [authFetch]);

  const loadPortfolioData = useCallback(
    async (isManualRefresh = false) => {
      if (isManualRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);
      setActionError(null);

      try {
        const result = await fetchPortfolioPayload();
        setTransactions(result.loadedTxs);
        setTopCoins(result.top250List);
        setMarketsById(result.map);
        setLastUpdated(result.lastUpdated);
        setLastUpdatedMs(result.lastUpdatedMs);
        setStale(result.stale);
        setStaleError(result.staleError);
      } catch (err) {
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong loading your portfolio."
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [fetchPortfolioPayload]
  );

  useEffect(() => {
    let active = true;
    fetchPortfolioPayload()
      .then((result) => {
        if (!active) return;
        setTransactions(result.loadedTxs);
        setTopCoins(result.top250List);
        setMarketsById(result.map);
        setLastUpdated(result.lastUpdated);
        setLastUpdatedMs(result.lastUpdatedMs);
        setStale(result.stale);
        setStaleError(result.staleError);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(
          err instanceof Error
            ? err.message
            : "Something went wrong loading your portfolio."
        );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchPortfolioPayload]);

  const summary = useMemo(
    () => calculatePortfolio(transactions, marketsById),
    [transactions, marketsById]
  );

  const history7d = useMemo(() => {
    return calculatePortfolio7dHistory(
      summary.holdings,
      marketsById,
      lastUpdatedMs || undefined
    );
  }, [summary.holdings, marketsById, lastUpdatedMs]);

  const handleOpenAdd = () => {
    setEditingTx(null);
    setPrefilledCoin(null);
    setModalOpen(true);
  };

  const handleQuickAdd = (coin: {
    coinId: string;
    coinSymbol: string;
    coinName: string;
    coinImage: string;
    currentPrice: number | null;
  }) => {
    setEditingTx(null);
    setPrefilledCoin({
      id: coin.coinId,
      symbol: coin.coinSymbol,
      name: coin.coinName,
      image: coin.coinImage,
      current_price: coin.currentPrice ?? undefined,
    });
    setModalOpen(true);
  };

  const handleEdit = (tx: Transaction) => {
    setPrefilledCoin(null);
    setEditingTx(tx);
    setModalOpen(true);
  };

  const handleDelete = async (tx: Transaction) => {
    setActionError(null);
    const res = await authFetch(
      `/api/portfolio/transactions/${encodeURIComponent(tx.id)}`,
      { method: "DELETE" }
    );
    const json = await res.json();
    if (!res.ok) {
      setActionError(json.error || "Failed to delete transaction.");
      return;
    }
    await loadPortfolioData(true);
  };

  if (loading) {
    return <PageLoadingSkeleton />;
  }

  return (
    <div className="space-y-6">
      {/* Header actions */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Your Portfolio
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lastUpdated
              ? `Prices updated ${formatRelativeTime(lastUpdated)} · USD`
              : "All values in USD"}
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => void loadPortfolioData(true)}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            <span>Refresh</span>
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Transaction</span>
          </button>
        </div>
      </div>

      {error && (
        <StatusBanner variant="error" title="Could not load portfolio">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void loadPortfolioData(false)}
              className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500"
            >
              Retry
            </button>
          </div>
        </StatusBanner>
      )}

      {actionError && (
        <StatusBanner variant="error" title="Action blocked">
          {actionError}
        </StatusBanner>
      )}

      <StaleDataBanner stale={stale} lastUpdated={lastUpdated} error={staleError} />

      {!error && transactions.length === 0 ? (
        <EmptyState
          icon={<PieChart className="h-6 w-6" />}
          title="No transactions yet"
          description="Add your first buy transaction to track live USD holdings, average cost, unrealized and realized P&L, allocation, and 7-day performance."
          action={
            <button
              type="button"
              onClick={handleOpenAdd}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Add First Transaction</span>
            </button>
          }
        />
      ) : (
        <>
          <SummaryCards summary={summary} />

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <AllocationChart
              allocation={summary.allocation}
              totalValue={summary.totalValue}
            />
            <PortfolioHistoryChart history={history7d} />
          </div>

          <HoldingsTable holdings={summary.holdings} onQuickAdd={handleQuickAdd} />

          <TransactionsTable
            transactions={transactions}
            onEdit={handleEdit}
            onDelete={handleDelete}
          />
        </>
      )}

      {modalOpen && (
        <TransactionModal
          key={editingTx?.id ?? prefilledCoin?.id ?? "new"}
          onClose={() => setModalOpen(false)}
          onSaved={() => loadPortfolioData(true)}
          editingTransaction={editingTx}
          initialCoin={prefilledCoin}
          topCoins={topCoins}
          allTransactions={transactions}
        />
      )}
    </div>
  );
}
