import type { CoinMarket, Transaction, TransactionType } from "@/lib/types";

const EPSILON = 1e-10;

export interface TransactionLike {
  id?: string;
  coinId: string;
  coinSymbol: string;
  coinName: string;
  coinImage?: string;
  type: TransactionType;
  quantity: number;
  priceUsd: number;
  date: string;
  createdAt?: string;
}

export interface TransactionValidationResult {
  valid: boolean;
  error?: string;
  offendingTxId?: string;
  availableQty?: number;
  requestedQty?: number;
}

export interface CoinPosition {
  coinId: string;
  coinSymbol: string;
  coinName: string;
  coinImage: string;
  quantity: number;
  avgCost: number;
  totalCostBasis: number;
  currentPrice: number | null;
  currentValue: number;
  unrealizedPnl: number;
  unrealizedPnlPct: number;
  realizedPnl: number;
  change24hUsd: number;
  change24hPct: number | null;
  allocationPct: number;
  hasMarketPrice: boolean;
}

export interface AllocationSlice {
  coinId: string;
  coinSymbol: string;
  coinName: string;
  value: number;
  percentage: number;
}

export interface PortfolioSummary {
  holdings: CoinPosition[];
  closedPositions: CoinPosition[];
  totalValue: number;
  totalCostBasis: number;
  totalUnrealizedPnl: number;
  totalUnrealizedPnlPct: number;
  totalRealizedPnl: number;
  total24hChangeUsd: number;
  total24hChangePct: number;
  allocation: AllocationSlice[];
}

export interface PortfolioHistoryPoint {
  timestamp: number;
  label: string;
  value: number;
}

export interface Portfolio7dHistory {
  points: PortfolioHistoryPoint[];
  startValue: number;
  endValue: number;
  changeUsd: number;
  changePct: number;
}

/**
 * Sorts transactions chronologically for deterministic average-cost accounting.
 * Ties on identical dates break by buy-before-sell, then createdAt, then id.
 */
export function sortTransactionsChronologically<T extends TransactionLike>(
  transactions: T[]
): T[] {
  return [...transactions].sort((a, b) => {
    const dateDiff = Date.parse(a.date) - Date.parse(b.date);
    if (dateDiff !== 0) return dateDiff;

    if (a.type !== b.type) {
      return a.type === "buy" ? -1 : 1;
    }

    const createdA = a.createdAt ? Date.parse(a.createdAt) : 0;
    const createdB = b.createdAt ? Date.parse(b.createdAt) : 0;
    if (createdA !== createdB) return createdA - createdB;

    return (a.id ?? "").localeCompare(b.id ?? "");
  });
}

/**
 * Validates that a coin's full chronological transaction history never goes negative.
 * Blocks overselling when adding a sell, or when editing/deleting an earlier buy.
 */
export function validateTransactionsForCoin(
  transactions: TransactionLike[]
): TransactionValidationResult {
  const sorted = sortTransactionsChronologically(transactions);
  let heldQty = 0;

  for (const tx of sorted) {
    if (!Number.isFinite(tx.quantity) || tx.quantity <= 0) {
      return {
        valid: false,
        error: "Transaction quantity must be greater than 0.",
        offendingTxId: tx.id,
      };
    }

    if (tx.type === "buy") {
      heldQty += tx.quantity;
    } else {
      if (tx.quantity > heldQty + EPSILON) {
        const available = Math.max(0, heldQty);
        return {
          valid: false,
          error: `Cannot sell ${formatTrimmedQty(tx.quantity)} ${tx.coinSymbol.toUpperCase()} — only ${formatTrimmedQty(available)} held at that transaction date.`,
          offendingTxId: tx.id,
          availableQty: available,
          requestedQty: tx.quantity,
        };
      }
      heldQty -= tx.quantity;
      if (heldQty < EPSILON) {
        heldQty = 0;
      }
    }
  }

  return { valid: true };
}

function formatTrimmedQty(qty: number): string {
  if (qty === 0) return "0";
  return Number(qty.toFixed(8)).toString();
}

/**
 * Computes a single coin's holding metrics using the average cost method.
 */
export function calculateCoinPosition(
  transactions: TransactionLike[],
  market?: CoinMarket | null
): CoinPosition {
  if (transactions.length === 0) {
    throw new Error("Cannot calculate coin position from empty transaction list.");
  }

  const sorted = sortTransactionsChronologically(transactions);
  const first = sorted[0];
  const latest = sorted[sorted.length - 1];

  let heldQty = 0;
  let totalCostBasis = 0;
  let realizedPnl = 0;

  for (const tx of sorted) {
    if (tx.type === "buy") {
      totalCostBasis += tx.quantity * tx.priceUsd;
      heldQty += tx.quantity;
    } else {
      const sellQty = Math.min(tx.quantity, heldQty);
      if (heldQty > EPSILON && sellQty > 0) {
        const currentAvgCost = totalCostBasis / heldQty;
        realizedPnl += (tx.priceUsd - currentAvgCost) * sellQty;
        totalCostBasis -= currentAvgCost * sellQty;
        heldQty -= sellQty;
      }
      if (heldQty < EPSILON) {
        heldQty = 0;
        totalCostBasis = 0;
      }
    }
  }

  const avgCost = heldQty > EPSILON ? totalCostBasis / heldQty : 0;
  const hasMarketPrice =
    typeof market?.current_price === "number" && Number.isFinite(market.current_price);
  const currentPrice = hasMarketPrice ? market!.current_price : null;
  const currentValue =
    currentPrice !== null && heldQty > EPSILON ? heldQty * currentPrice : 0;
  const unrealizedPnl =
    currentPrice !== null && heldQty > EPSILON ? currentValue - totalCostBasis : 0;
  const unrealizedPnlPct =
    currentPrice !== null && totalCostBasis > EPSILON
      ? (unrealizedPnl / totalCostBasis) * 100
      : 0;

  let change24hUsd = 0;
  const change24hPct =
    typeof market?.price_change_percentage_24h === "number" &&
    Number.isFinite(market.price_change_percentage_24h)
      ? market.price_change_percentage_24h
      : null;

  if (heldQty > EPSILON && hasMarketPrice) {
    if (
      typeof market?.price_change_24h === "number" &&
      Number.isFinite(market.price_change_24h)
    ) {
      change24hUsd = heldQty * market.price_change_24h;
    } else if (change24hPct !== null && change24hPct > -100) {
      const value24hAgo = currentValue / (1 + change24hPct / 100);
      change24hUsd = currentValue - value24hAgo;
    }
  }

  return {
    coinId: first.coinId,
    coinSymbol: market?.symbol || latest.coinSymbol,
    coinName: market?.name || latest.coinName,
    coinImage: market?.image || latest.coinImage || "",
    quantity: heldQty,
    avgCost,
    totalCostBasis,
    currentPrice,
    currentValue,
    unrealizedPnl,
    unrealizedPnlPct,
    realizedPnl,
    change24hUsd,
    change24hPct,
    allocationPct: 0,
    hasMarketPrice,
  };
}

/**
 * Computes full portfolio holdings, closed positions, totals, P&L, 24h change, and allocation.
 */
export function calculatePortfolio(
  transactions: Pick<
    Transaction,
    "id" | "coinId" | "coinSymbol" | "coinName" | "coinImage" | "type" | "quantity" | "priceUsd" | "date" | "createdAt"
  >[],
  marketsById: Record<string, CoinMarket>
): PortfolioSummary {
  const byCoin = new Map<string, TransactionLike[]>();
  for (const tx of transactions) {
    const list = byCoin.get(tx.coinId) ?? [];
    list.push(tx);
    byCoin.set(tx.coinId, list);
  }

  const holdings: CoinPosition[] = [];
  const closedPositions: CoinPosition[] = [];

  for (const [coinId, coinTxs] of byCoin.entries()) {
    const pos = calculateCoinPosition(coinTxs, marketsById[coinId]);
    if (pos.quantity > EPSILON) {
      holdings.push(pos);
    } else {
      closedPositions.push(pos);
    }
  }

  holdings.sort((a, b) => b.currentValue - a.currentValue);
  closedPositions.sort((a, b) => Math.abs(b.realizedPnl) - Math.abs(a.realizedPnl));

  const totalValue = holdings.reduce((sum, h) => sum + h.currentValue, 0);
  const totalCostBasis = holdings.reduce((sum, h) => sum + h.totalCostBasis, 0);
  const totalUnrealizedPnl = holdings.reduce((sum, h) => sum + h.unrealizedPnl, 0);
  const totalUnrealizedPnlPct =
    totalCostBasis > EPSILON ? (totalUnrealizedPnl / totalCostBasis) * 100 : 0;

  const totalRealizedPnl =
    holdings.reduce((sum, h) => sum + h.realizedPnl, 0) +
    closedPositions.reduce((sum, c) => sum + c.realizedPnl, 0);

  const total24hChangeUsd = holdings.reduce((sum, h) => sum + h.change24hUsd, 0);
  const value24hAgo = totalValue - total24hChangeUsd;
  const total24hChangePct =
    value24hAgo > EPSILON ? (total24hChangeUsd / value24hAgo) * 100 : 0;

  const allocation: AllocationSlice[] = holdings
    .filter((h) => h.currentValue > 0)
    .map((h) => {
      const pct = totalValue > EPSILON ? (h.currentValue / totalValue) * 100 : 0;
      h.allocationPct = pct;
      return {
        coinId: h.coinId,
        coinSymbol: h.coinSymbol,
        coinName: h.coinName,
        value: h.currentValue,
        percentage: pct,
      };
    });

  return {
    holdings,
    closedPositions,
    totalValue,
    totalCostBasis,
    totalUnrealizedPnl,
    totalUnrealizedPnlPct,
    totalRealizedPnl,
    total24hChangeUsd,
    total24hChangePct,
    allocation,
  };
}

/**
 * Computes the 7-day historical USD value of CURRENT holdings using CoinGecko's 7d hourly sparklines
 * (included in the cached /coins/markets?sparkline=true call — zero extra API calls).
 */
export function calculatePortfolio7dHistory(
  holdings: CoinPosition[],
  marketsById: Record<string, CoinMarket>,
  endTimestampMs = Date.now()
): Portfolio7dHistory {
  const activeHoldings = holdings.filter((h) => h.quantity > EPSILON);
  if (activeHoldings.length === 0) {
    return { points: [], startValue: 0, endValue: 0, changeUsd: 0, changePct: 0 };
  }

  const sparklineLengths = activeHoldings
    .map((h) => marketsById[h.coinId]?.sparkline_in_7d?.price?.length ?? 0)
    .filter((len) => len >= 2);

  if (sparklineLengths.length === 0) {
    return { points: [], startValue: 0, endValue: 0, changeUsd: 0, changePct: 0 };
  }

  // Align all coins from the latest point backward using the minimum shared length
  const numPoints = Math.min(...sparklineLengths);
  const intervalMs = (7 * 24 * 60 * 60 * 1000) / Math.max(1, numPoints - 1);
  const points: PortfolioHistoryPoint[] = [];

  for (let i = 0; i < numPoints; i++) {
    let totalAtIndex = 0;
    const offsetFromEnd = numPoints - 1 - i;

    for (const h of activeHoldings) {
      const spark = marketsById[h.coinId]?.sparkline_in_7d?.price;
      if (spark && spark.length >= numPoints) {
        const price = spark[spark.length - 1 - offsetFromEnd];
        if (Number.isFinite(price)) {
          totalAtIndex += h.quantity * price;
          continue;
        }
      }
      // Fallback for a held coin without sparkline data: hold its current price steady
      if (h.currentPrice !== null) {
        totalAtIndex += h.quantity * h.currentPrice;
      }
    }

    const timestamp = Math.round(endTimestampMs - offsetFromEnd * intervalMs);
    const dt = new Date(timestamp);
    const label = dt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
    });

    points.push({
      timestamp,
      label,
      value: Math.round(totalAtIndex * 100) / 100,
    });
  }

  const startValue = points[0]?.value ?? 0;
  const endValue = points[points.length - 1]?.value ?? 0;
  const changeUsd = endValue - startValue;
  const changePct = startValue > EPSILON ? (changeUsd / startValue) * 100 : 0;

  return {
    points,
    startValue,
    endValue,
    changeUsd,
    changePct,
  };
}
