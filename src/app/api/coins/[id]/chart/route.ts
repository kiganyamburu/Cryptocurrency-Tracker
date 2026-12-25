import { NextResponse } from "next/server";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";
import { CoinGeckoError } from "@/lib/coingecko/client";
import {
  getCoinChart135d,
  getMarketsWithExtras,
} from "@/lib/coingecko/cache";
import { buildChartWithIndicators } from "@/lib/calculations/indicators";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await verifyAuthRequest(request);

    const { id } = await context.params;
    const coinId = id.trim().toLowerCase();
    if (!coinId || !/^[a-z0-9-]+$/.test(coinId) || coinId.length > 100) {
      return NextResponse.json({ error: "Invalid coin ID." }, { status: 400 });
    }

    const { searchParams } = new URL(request.url);
    const daysParam = Number(searchParams.get("days") ?? "30");
    const windowDays: 7 | 30 | 90 =
      daysParam === 7 ? 7 : daysParam === 90 ? 90 : 30;

    const [chartResult, marketsResult] = await Promise.all([
      getCoinChart135d(coinId),
      getMarketsWithExtras([coinId]),
    ]);

    const indicators = buildChartWithIndicators(
      chartResult.data.prices,
      windowDays
    );
    const coin = marketsResult.data.byId[coinId] ?? null;

    return NextResponse.json({
      coinId,
      windowDays,
      coin,
      indicators,
      lastUpdated: chartResult.lastUpdated,
      marketLastUpdated: marketsResult.lastUpdated,
      stale: chartResult.stale || marketsResult.stale,
      error: chartResult.error || marketsResult.error,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof CoinGeckoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/coins/[id]/chart error:", err);
    return NextResponse.json(
      { error: "Failed to load coin chart data." },
      { status: 500 }
    );
  }
}
