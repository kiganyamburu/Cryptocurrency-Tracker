export interface IndicatorPoint {
  timestamp: number;
  dateLabel: string;
  price: number;
  sma7: number | null;
  sma30: number | null;
  rsi14: number | null;
}

export interface ChartIndicatorsResult {
  points: IndicatorPoint[];
  latestPrice: number | null;
  latestSma7: number | null;
  latestSma30: number | null;
  latestRsi14: number | null;
  periodChangeUsd: number;
  periodChangePct: number;
}

/**
 * Computes Simple Moving Average (SMA) for a given period.
 * Returns null for indices before `period - 1`.
 */
export function calculateSMA(values: number[], period: number): (number | null)[] {
  if (period <= 0) {
    throw new Error("SMA period must be a positive integer.");
  }
  const result: (number | null)[] = new Array(values.length).fill(null);
  if (values.length < period) return result;

  let windowSum = 0;
  for (let i = 0; i < values.length; i++) {
    windowSum += values[i];
    if (i >= period) {
      windowSum -= values[i - period];
    }
    if (i >= period - 1) {
      result[i] = windowSum / period;
    }
  }
  return result;
}

/**
 * Computes Wilder's Relative Strength Index (RSI) over `period` bars (default 14).
 * Returns null for indices < period.
 */
export function calculateRSI(values: number[], period = 14): (number | null)[] {
  if (period <= 0) {
    throw new Error("RSI period must be a positive integer.");
  }
  const result: (number | null)[] = new Array(values.length).fill(null);
  if (values.length <= period) return result;

  let gainSum = 0;
  let lossSum = 0;

  for (let i = 1; i <= period; i++) {
    const delta = values[i] - values[i - 1];
    if (delta > 0) gainSum += delta;
    else if (delta < 0) lossSum += Math.abs(delta);
  }

  let avgGain = gainSum / period;
  let avgLoss = lossSum / period;

  const computeRsiValue = (g: number, l: number): number => {
    if (g === 0 && l === 0) return 50;
    if (l === 0) return 100;
    const rs = g / l;
    return 100 - 100 / (1 + rs);
  };

  result[period] = computeRsiValue(avgGain, avgLoss);

  for (let i = period + 1; i < values.length; i++) {
    const delta = values[i] - values[i - 1];
    const gain = delta > 0 ? delta : 0;
    const loss = delta < 0 ? Math.abs(delta) : 0;

    avgGain = (avgGain * (period - 1) + gain) / period;
    avgLoss = (avgLoss * (period - 1) + loss) / period;
    result[i] = computeRsiValue(avgGain, avgLoss);
  }

  return result;
}

/**
 * Deduplicates CoinGecko daily [timestamp, price] pairs by UTC day (keeping the latest point
 * for the current incomplete day so indicators align on daily closes), computes SMA-7, SMA-30,
 * and 14-day RSI across the full series (including warmup history), and slices to the requested window.
 */
export function buildChartWithIndicators(
  rawPrices: [number, number][],
  windowDays: 7 | 30 | 90
): ChartIndicatorsResult {
  if (!Array.isArray(rawPrices) || rawPrices.length === 0) {
    return {
      points: [],
      latestPrice: null,
      latestSma7: null,
      latestSma30: null,
      latestRsi14: null,
      periodChangeUsd: 0,
      periodChangePct: 0,
    };
  }

  // Sort ascending and collapse same-UTC-day duplicates (CoinGecko often appends a live point for today)
  const sorted = [...rawPrices]
    .filter(
      (p) =>
        Array.isArray(p) &&
        p.length >= 2 &&
        Number.isFinite(p[0]) &&
        Number.isFinite(p[1])
    )
    .sort((a, b) => a[0] - b[0]);

  const byUtcDay = new Map<string, [number, number]>();
  for (const point of sorted) {
    const dayKey = new Date(point[0]).toISOString().slice(0, 10);
    byUtcDay.set(dayKey, point);
  }

  const dailySeries = Array.from(byUtcDay.values()).sort((a, b) => a[0] - b[0]);
  const closePrices = dailySeries.map((p) => p[1]);

  const sma7Full = calculateSMA(closePrices, 7);
  const sma30Full = calculateSMA(closePrices, 30);
  const rsi14Full = calculateRSI(closePrices, 14);

  const allPoints: IndicatorPoint[] = dailySeries.map(([ts, price], idx) => {
    const dt = new Date(ts);
    const dateLabel = dt.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    });
    return {
      timestamp: ts,
      dateLabel,
      price,
      sma7: sma7Full[idx],
      sma30: sma30Full[idx],
      rsi14: rsi14Full[idx],
    };
  });

  // Slice to the requested trailing window (e.g., 7, 30, or 90 days)
  const sliceCount = Math.min(allPoints.length, windowDays);
  const points = allPoints.slice(allPoints.length - sliceCount);

  const first = points[0];
  const last = points[points.length - 1];
  const periodChangeUsd = first && last ? last.price - first.price : 0;
  const periodChangePct =
    first && last && first.price > 0
      ? ((last.price - first.price) / first.price) * 100
      : 0;

  return {
    points,
    latestPrice: last?.price ?? null,
    latestSma7: last?.sma7 ?? null,
    latestSma30: last?.sma30 ?? null,
    latestRsi14: last?.rsi14 ?? null,
    periodChangeUsd,
    periodChangePct,
  };
}
