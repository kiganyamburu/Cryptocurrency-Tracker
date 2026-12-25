import { describe, expect, it } from "vitest";
import type { CoinMarket } from "@/lib/types";
import {
  calculateCoinPosition,
  calculatePortfolio,
  calculatePortfolio7dHistory,
  validateTransactionsForCoin,
  type TransactionLike,
} from "./portfolio";

function makeMarket(overrides: Partial<CoinMarket> & { id: string }): CoinMarket {
  return {
    symbol: overrides.id.slice(0, 3),
    name: overrides.id,
    image: "",
    current_price: 100,
    market_cap: 1_000_000,
    market_cap_rank: 1,
    total_volume: 100_000,
    high_24h: 105,
    low_24h: 95,
    price_change_24h: 5,
    price_change_percentage_24h: 5.26,
    price_change_percentage_7d_in_currency: 10,
    circulating_supply: 10_000,
    total_supply: 10_000,
    ath: 120,
    atl: 10,
    sparkline_in_7d: { price: [90, 95, 100] },
    ...overrides,
  };
}

describe("validateTransactionsForCoin", () => {
  it("allows valid buy and partial/full sell sequences", () => {
    const txs: TransactionLike[] = [
      {
        id: "1",
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        type: "buy",
        quantity: 1.5,
        priceUsd: 40000,
        date: "2026-01-01T00:00:00Z",
      },
      {
        id: "2",
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        type: "sell",
        quantity: 0.5,
        priceUsd: 50000,
        date: "2026-01-10T00:00:00Z",
      },
      {
        id: "3",
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        type: "sell",
        quantity: 1.0,
        priceUsd: 55000,
        date: "2026-01-20T00:00:00Z",
      },
    ];

    expect(validateTransactionsForCoin(txs).valid).toBe(true);
  });

  it("blocks selling more than held", () => {
    const txs: TransactionLike[] = [
      {
        id: "1",
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        type: "buy",
        quantity: 1,
        priceUsd: 40000,
        date: "2026-01-01T00:00:00Z",
      },
      {
        id: "2",
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        type: "sell",
        quantity: 1.25,
        priceUsd: 50000,
        date: "2026-01-05T00:00:00Z",
      },
    ];

    const res = validateTransactionsForCoin(txs);
    expect(res.valid).toBe(false);
    expect(res.offendingTxId).toBe("2");
    expect(res.availableQty).toBeCloseTo(1, 8);
    expect(res.requestedQty).toBeCloseTo(1.25, 8);
  });

  it("blocks a sell dated earlier than the buy", () => {
    const txs: TransactionLike[] = [
      {
        id: "buy-later",
        coinId: "ethereum",
        coinSymbol: "eth",
        coinName: "Ethereum",
        type: "buy",
        quantity: 5,
        priceUsd: 3000,
        date: "2026-02-01T00:00:00Z",
      },
      {
        id: "sell-earlier",
        coinId: "ethereum",
        coinSymbol: "eth",
        coinName: "Ethereum",
        type: "sell",
        quantity: 2,
        priceUsd: 3100,
        date: "2026-01-15T00:00:00Z",
      },
    ];

    const res = validateTransactionsForCoin(txs);
    expect(res.valid).toBe(false);
    expect(res.offendingTxId).toBe("sell-earlier");
  });

  it("handles floating-point precision safely (0.1 + 0.2 - 0.3)", () => {
    const txs: TransactionLike[] = [
      {
        id: "1",
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        type: "buy",
        quantity: 0.1,
        priceUsd: 60000,
        date: "2026-01-01T00:00:00Z",
      },
      {
        id: "2",
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        type: "buy",
        quantity: 0.2,
        priceUsd: 62000,
        date: "2026-01-02T00:00:00Z",
      },
      {
        id: "3",
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        type: "sell",
        quantity: 0.3,
        priceUsd: 65000,
        date: "2026-01-03T00:00:00Z",
      },
    ];

    expect(validateTransactionsForCoin(txs).valid).toBe(true);
  });
});

describe("calculateCoinPosition (Average Cost Method)", () => {
  it("computes weighted average cost and unrealized P&L across multiple buys", () => {
    const txs: TransactionLike[] = [
      {
        id: "1",
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        type: "buy",
        quantity: 1,
        priceUsd: 40000,
        date: "2026-01-01T00:00:00Z",
      },
      {
        id: "2",
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        type: "buy",
        quantity: 3,
        priceUsd: 60000,
        date: "2026-01-10T00:00:00Z",
      },
    ];
    // Total cost = 40k + 180k = 220k for 4 BTC -> avgCost = 55k
    const market = makeMarket({
      id: "bitcoin",
      symbol: "btc",
      name: "Bitcoin",
      current_price: 70000,
      price_change_24h: 2000,
      price_change_percentage_24h: 2.94,
    });

    const pos = calculateCoinPosition(txs, market);
    expect(pos.quantity).toBeCloseTo(4, 8);
    expect(pos.avgCost).toBeCloseTo(55000, 6);
    expect(pos.totalCostBasis).toBeCloseTo(220000, 6);
    expect(pos.currentValue).toBeCloseTo(280000, 6);
    expect(pos.unrealizedPnl).toBeCloseTo(60000, 6);
    expect(pos.unrealizedPnlPct).toBeCloseTo((60000 / 220000) * 100, 4);
    expect(pos.realizedPnl).toBeCloseTo(0, 6);
    expect(pos.change24hUsd).toBeCloseTo(8000, 6);
  });

  it("computes realized P&L on partial sell while preserving avg cost per remaining unit", () => {
    const txs: TransactionLike[] = [
      {
        id: "1",
        coinId: "ethereum",
        coinSymbol: "eth",
        coinName: "Ethereum",
        type: "buy",
        quantity: 2,
        priceUsd: 2000,
        date: "2026-01-01T00:00:00Z",
      },
      {
        id: "2",
        coinId: "ethereum",
        coinSymbol: "eth",
        coinName: "Ethereum",
        type: "buy",
        quantity: 2,
        priceUsd: 3000,
        date: "2026-01-05T00:00:00Z",
      },
      // Before sell: 4 ETH @ avg $2500 ($10,000 cost basis)
      {
        id: "3",
        coinId: "ethereum",
        coinSymbol: "eth",
        coinName: "Ethereum",
        type: "sell",
        quantity: 1,
        priceUsd: 3500,
        date: "2026-01-10T00:00:00Z",
      },
      // Realized = (3500 - 2500) * 1 = +$1000; Remaining: 3 ETH @ $2500 ($7500 cost)
    ];

    const market = makeMarket({
      id: "ethereum",
      current_price: 3200,
      price_change_24h: -100,
      price_change_percentage_24h: -3.03,
    });

    const pos = calculateCoinPosition(txs, market);
    expect(pos.quantity).toBeCloseTo(3, 8);
    expect(pos.avgCost).toBeCloseTo(2500, 6);
    expect(pos.totalCostBasis).toBeCloseTo(7500, 6);
    expect(pos.realizedPnl).toBeCloseTo(1000, 6);
    expect(pos.currentValue).toBeCloseTo(9600, 6);
    expect(pos.unrealizedPnl).toBeCloseTo(2100, 6);
    expect(pos.change24hUsd).toBeCloseTo(-300, 6);
  });

  it("resets cost basis cleanly after a full exit and re-entry", () => {
    const txs: TransactionLike[] = [
      {
        id: "1",
        coinId: "solana",
        coinSymbol: "sol",
        coinName: "Solana",
        type: "buy",
        quantity: 10,
        priceUsd: 100,
        date: "2026-01-01T00:00:00Z",
      },
      {
        id: "2",
        coinId: "solana",
        coinSymbol: "sol",
        coinName: "Solana",
        type: "sell",
        quantity: 10,
        priceUsd: 150,
        date: "2026-01-05T00:00:00Z",
      },
      // Realized +500, held = 0, cost = 0
      {
        id: "3",
        coinId: "solana",
        coinSymbol: "sol",
        coinName: "Solana",
        type: "buy",
        quantity: 5,
        priceUsd: 200,
        date: "2026-01-10T00:00:00Z",
      },
      // New avg cost MUST be 200, NOT blended with old 100
    ];

    const market = makeMarket({ id: "solana", current_price: 180, price_change_24h: 0 });
    const pos = calculateCoinPosition(txs, market);
    expect(pos.quantity).toBeCloseTo(5, 8);
    expect(pos.avgCost).toBeCloseTo(200, 6);
    expect(pos.totalCostBasis).toBeCloseTo(1000, 6);
    expect(pos.realizedPnl).toBeCloseTo(500, 6);
    expect(pos.unrealizedPnl).toBeCloseTo(-100, 6);
  });
});

describe("calculatePortfolio", () => {
  it("aggregates active holdings, closed realized P&L, 24h change, and allocation %", () => {
    const txs = [
      {
        id: "1",
        coinId: "bitcoin",
        coinSymbol: "btc",
        coinName: "Bitcoin",
        coinImage: "",
        type: "buy" as const,
        quantity: 1,
        priceUsd: 50000,
        date: "2026-01-01T00:00:00Z",
        createdAt: "2026-01-01T00:00:00Z",
      },
      {
        id: "2",
        coinId: "ethereum",
        coinSymbol: "eth",
        coinName: "Ethereum",
        coinImage: "",
        type: "buy" as const,
        quantity: 10,
        priceUsd: 2000,
        date: "2026-01-01T00:00:00Z",
        createdAt: "2026-01-01T00:00:00Z",
      },
      // Closed position: bought & sold DOGE for -$200 realized loss
      {
        id: "3",
        coinId: "dogecoin",
        coinSymbol: "doge",
        coinName: "Dogecoin",
        coinImage: "",
        type: "buy" as const,
        quantity: 1000,
        priceUsd: 0.5,
        date: "2026-01-01T00:00:00Z",
        createdAt: "2026-01-01T00:00:00Z",
      },
      {
        id: "4",
        coinId: "dogecoin",
        coinSymbol: "doge",
        coinName: "Dogecoin",
        coinImage: "",
        type: "sell" as const,
        quantity: 1000,
        priceUsd: 0.3,
        date: "2026-01-03T00:00:00Z",
        createdAt: "2026-01-03T00:00:00Z",
      },
    ];

    const markets: Record<string, CoinMarket> = {
      bitcoin: makeMarket({
        id: "bitcoin",
        symbol: "btc",
        name: "Bitcoin",
        current_price: 60000,
        price_change_24h: 3000,
        price_change_percentage_24h: 5.26,
      }),
      ethereum: makeMarket({
        id: "ethereum",
        symbol: "eth",
        name: "Ethereum",
        current_price: 2000,
        price_change_24h: -100,
        price_change_percentage_24h: -4.76,
      }),
    };

    const summary = calculatePortfolio(txs, markets);
    expect(summary.holdings).toHaveLength(2);
    expect(summary.closedPositions).toHaveLength(1);
    expect(summary.totalValue).toBeCloseTo(80000, 6); // 60k BTC + 20k ETH
    expect(summary.totalCostBasis).toBeCloseTo(70000, 6); // 50k + 20k
    expect(summary.totalUnrealizedPnl).toBeCloseTo(10000, 6);
    expect(summary.totalRealizedPnl).toBeCloseTo(-200, 6);
    expect(summary.total24hChangeUsd).toBeCloseTo(2000, 6); // +3000 - 1000
    expect(summary.total24hChangePct).toBeCloseTo((2000 / 78000) * 100, 4);

    // Allocation percentages: BTC 75%, ETH 25%
    expect(summary.allocation[0].coinId).toBe("bitcoin");
    expect(summary.allocation[0].percentage).toBeCloseTo(75, 4);
    expect(summary.allocation[1].coinId).toBe("ethereum");
    expect(summary.allocation[1].percentage).toBeCloseTo(25, 4);
  });
});

describe("calculatePortfolio7dHistory", () => {
  it("aligns sparklines of different lengths from the end and sums current holdings value", () => {
    const holdings = [
      calculateCoinPosition(
        [
          {
            coinId: "bitcoin",
            coinSymbol: "btc",
            coinName: "Bitcoin",
            type: "buy",
            quantity: 2,
            priceUsd: 50000,
            date: "2026-01-01T00:00:00Z",
          },
        ],
        makeMarket({ id: "bitcoin", current_price: 60000 })
      ),
      calculateCoinPosition(
        [
          {
            coinId: "ethereum",
            coinSymbol: "eth",
            coinName: "Ethereum",
            type: "buy",
            quantity: 10,
            priceUsd: 2000,
            date: "2026-01-01T00:00:00Z",
          },
        ],
        makeMarket({ id: "ethereum", current_price: 3000 })
      ),
    ];

    const markets: Record<string, CoinMarket> = {
      // BTC has 4 points, ETH has 3 points -> align last 3 points!
      bitcoin: makeMarket({
        id: "bitcoin",
        current_price: 60000,
        sparkline_in_7d: { price: [40000, 50000, 55000, 60000] },
      }),
      ethereum: makeMarket({
        id: "ethereum",
        current_price: 3000,
        sparkline_in_7d: { price: [2000, 2500, 3000] },
      }),
    };

    const history = calculatePortfolio7dHistory(holdings, markets, 1_700_000_000_000);
    expect(history.points).toHaveLength(3);
    // Point 0: 2*50000 + 10*2000 = 120,000
    expect(history.points[0].value).toBeCloseTo(120000, 2);
    // Point 1: 2*55000 + 10*2500 = 135,000
    expect(history.points[1].value).toBeCloseTo(135000, 2);
    // Point 2: 2*60000 + 10*3000 = 150,000
    expect(history.points[2].value).toBeCloseTo(150000, 2);
    expect(history.changeUsd).toBeCloseTo(30000, 2);
    expect(history.changePct).toBeCloseTo(25, 4);
  });
});
