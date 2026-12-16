"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";
import type { AlertCondition, CoinMarket, PriceAlert } from "@/lib/types";
import { formatRelativeTime } from "@/lib/format";
import { PageLoadingSkeleton } from "@/components/ui/Skeleton";
import { StatusBanner } from "@/components/ui/StatusBanner";
import { StaleDataBanner } from "@/components/ui/StaleDataBanner";
import { AlertForm } from "@/components/alerts/AlertForm";
import { AlertList } from "@/components/alerts/AlertList";
import { NotificationPanel } from "@/components/alerts/NotificationPanel";

function AlertsPageContent() {
  const { authFetch } = useAuth();
  const searchParams = useSearchParams();
  const preselectCoinId = searchParams.get("coin")?.trim().toLowerCase() || null;

  const [alerts, setAlerts] = useState<PriceAlert[]>([]);
  const [topCoins, setTopCoins] = useState<CoinMarket[]>([]);
  const [marketsById, setMarketsById] = useState<Record<string, CoinMarket>>({});
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [stale, setStale] = useState(false);
  const [staleError, setStaleError] = useState<string | undefined>(undefined);

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const fetchAlertsPayload = useCallback(async () => {
    const alertsRes = await authFetch("/api/alerts");
    const alertsJson = await alertsRes.json();
    if (!alertsRes.ok) {
      throw new Error(alertsJson.error || "Failed to load price alerts.");
    }
    const loadedAlerts: PriceAlert[] = Array.isArray(alertsJson.alerts)
      ? alertsJson.alerts
      : [];

    const extraIds = Array.from(
      new Set(
        [
          ...loadedAlerts.map((a) => a.coinId),
          ...(preselectCoinId ? [preselectCoinId] : []),
        ].filter(Boolean)
      )
    );
    const query =
      extraIds.length > 0
        ? `?extraIds=${encodeURIComponent(extraIds.join(","))}`
        : "";
    const mktRes = await authFetch(`/api/coins/markets${query}`);
    const mktJson = await mktRes.json();
    if (!mktRes.ok) {
      throw new Error(mktJson.error || "Failed to load market prices.");
    }

    const allCoins: CoinMarket[] = Array.isArray(mktJson.coins)
      ? mktJson.coins
      : [];
    const top250: CoinMarket[] = Array.isArray(mktJson.top250)
      ? mktJson.top250
      : allCoins;
    const map: Record<string, CoinMarket> = {};
    for (const c of allCoins) map[c.id] = c;

    return {
      alerts: loadedAlerts,
      top250,
      map,
      lastUpdated: (mktJson.lastUpdated as string | null) ?? null,
      stale: Boolean(mktJson.stale),
      staleError: mktJson.error as string | undefined,
    };
  }, [authFetch, preselectCoinId]);

  useEffect(() => {
    let active = true;
    fetchAlertsPayload()
      .then((res) => {
        if (!active) return;
        setAlerts(res.alerts);
        setTopCoins(res.top250);
        setMarketsById(res.map);
        setLastUpdated(res.lastUpdated);
        setStale(res.stale);
        setStaleError(res.staleError);
        setError(null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err instanceof Error ? err.message : "Failed to load alerts.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [fetchAlertsPayload]);

  const reload = async () => {
    setRefreshing(true);
    setError(null);
    try {
      const res = await fetchAlertsPayload();
      setAlerts(res.alerts);
      setTopCoins(res.top250);
      setMarketsById(res.map);
      setLastUpdated(res.lastUpdated);
      setStale(res.stale);
      setStaleError(res.staleError);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to refresh alerts.");
    } finally {
      setRefreshing(false);
    }
  };

  const handleRearm = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await authFetch(`/api/alerts/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify({ action: "rearm" }),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to re-arm alert.");
      }
      setAlerts((prev) => prev.map((a) => (a.id === id ? json.alert : a)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to re-arm alert.");
    } finally {
      setBusyId(null);
    }
  };

  const handleUpdate = async (
    id: string,
    payload: { condition: AlertCondition; targetPrice: number; rearm?: boolean }
  ) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await authFetch(`/api/alerts/${encodeURIComponent(id)}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to update alert.");
      }
      setAlerts((prev) => prev.map((a) => (a.id === id ? json.alert : a)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update alert.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (id: string) => {
    setBusyId(id);
    setError(null);
    try {
      const res = await authFetch(`/api/alerts/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const json = await res.json();
      if (!res.ok) {
        throw new Error(json.error || "Failed to delete alert.");
      }
      setAlerts((prev) => prev.filter((a) => a.id !== id));
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete alert.");
    } finally {
      setBusyId(null);
    }
  };

  const initialCoin = useMemo(() => {
    if (!preselectCoinId) return null;
    const match = marketsById[preselectCoinId];
    if (!match) return null;
    return {
      id: match.id,
      symbol: match.symbol,
      name: match.name,
      image: match.image,
      current_price: match.current_price,
    };
  }, [preselectCoinId, marketsById]);

  if (loading) {
    return <PageLoadingSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white">
            Price Alerts
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {lastUpdated
              ? `Reference prices updated ${formatRelativeTime(lastUpdated)} · Checked every 15 min`
              : "Set above/below USD targets and receive in-app & browser notifications"}
          </p>
        </div>

        <button
          type="button"
          onClick={() => void reload()}
          disabled={refreshing}
          className="inline-flex items-center gap-1.5 self-start rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800 sm:self-auto"
        >
          <RefreshCw
            className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          <span>Refresh</span>
        </button>
      </div>

      {error && (
        <StatusBanner variant="error" title="Alerts error">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <button
              type="button"
              onClick={() => void reload()}
              className="rounded-lg bg-rose-600 px-3 py-1 text-xs font-semibold text-white hover:bg-rose-500"
            >
              Retry
            </button>
          </div>
        </StatusBanner>
      )}

      <StaleDataBanner stale={stale} lastUpdated={lastUpdated} error={staleError} />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <AlertForm
            key={initialCoin?.id ?? "default"}
            topCoins={topCoins}
            initialCoin={initialCoin}
            onCreated={reload}
          />
        </div>

        <div className="space-y-6 lg:col-span-8">
          <AlertList
            alerts={alerts}
            marketsById={marketsById}
            busyId={busyId}
            onRearm={handleRearm}
            onUpdate={handleUpdate}
            onDelete={handleDelete}
          />
          <NotificationPanel />
        </div>
      </div>
    </div>
  );
}

export default function AlertsPage() {
  return (
    <Suspense fallback={<PageLoadingSkeleton />}>
      <AlertsPageContent />
    </Suspense>
  );
}
