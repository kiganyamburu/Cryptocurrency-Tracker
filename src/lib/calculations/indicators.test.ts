import { describe, expect, it } from "vitest";
import {
  buildChartWithIndicators,
  calculateRSI,
  calculateSMA,
} from "./indicators";

describe("calculateSMA", () => {
  it("computes exact moving averages and nulls for warmup indices", () => {
    const values = [10, 20, 30, 40, 50];
    const sma3 = calculateSMA(values, 3);
    expect(sma3).toEqual([null, null, 20, 30, 40]);
  });

  it("handles period larger than series length", () => {
    expect(calculateSMA([1, 2], 7)).toEqual([null, null]);
  });
});

describe("calculateRSI", () => {
  it("returns 100 for strictly rising series and 0 for strictly falling series", () => {
    const rising = Array.from({ length: 20 }, (_, i) => 100 + i * 2);
    const rsiUp = calculateRSI(rising, 14);
    expect(rsiUp[13]).toBeNull();
    expect(rsiUp[14]).toBeCloseTo(100, 6);
    expect(rsiUp[19]).toBeCloseTo(100, 6);

    const falling = Array.from({ length: 20 }, (_, i) => 200 - i * 3);
    const rsiDown = calculateRSI(falling, 14);
    expect(rsiDown[14]).toBeCloseTo(0, 6);
    expect(rsiDown[19]).toBeCloseTo(0, 6);
  });

  it("returns 50 for a completely flat series", () => {
    const flat = Array.from({ length: 20 }, () => 50);
    const rsi = calculateRSI(flat, 14);
    expect(rsi[14]).toBeCloseTo(50, 6);
    expect(rsi[19]).toBeCloseTo(50, 6);
  });

  it("computes accurate Wilder smoothed 14-day RSI for mixed movements", () => {
    // Alternating +2, -1 over 15 bars -> 7 gains (+2 each = 14) and 7 losses (1 each = 7) in first 14 changes
    // avgGain = 14/14 = 1, avgLoss = 7/14 = 0.5 -> RS = 2 -> RSI = 100 - 100/3 = 66.6667
    const prices = [100];
    for (let i = 1; i <= 14; i++) {
      prices.push(prices[i - 1] + (i % 2 === 1 ? 2 : -1));
    }
    const rsi = calculateRSI(prices, 14);
    expect(rsi[14]).toBeCloseTo(66.6667, 3);
  });
});

describe("buildChartWithIndicators", () => {
  it("computes warmed-up SMA-7, SMA-30, and RSI-14 from day 1 of a 90-day window when extra history is fetched", () => {
    const dayMs = 24 * 60 * 60 * 1000;
    const startMs = Date.UTC(2026, 0, 1);
    // 135 daily points (45 days warmup + 90 days display)
    const raw: [number, number][] = Array.from({ length: 135 }, (_, i) => [
      startMs + i * dayMs,
      100 + Math.sin(i / 4) * 10 + i * 0.5,
    ]);

    const res90 = buildChartWithIndicators(raw, 90);
    expect(res90.points).toHaveLength(90);
    // First point of the 90-day chart MUST already have non-null SMA7, SMA30, and RSI14!
    expect(res90.points[0].sma7).not.toBeNull();
    expect(res90.points[0].sma30).not.toBeNull();
    expect(res90.points[0].rsi14).not.toBeNull();
    expect(res90.latestRsi14).toBeGreaterThanOrEqual(0);
    expect(res90.latestRsi14).toBeLessThanOrEqual(100);

    const res7 = buildChartWithIndicators(raw, 7);
    expect(res7.points).toHaveLength(7);
    expect(res7.points[0].sma30).not.toBeNull();
    expect(res7.points[0].rsi14).not.toBeNull();
  });
});
