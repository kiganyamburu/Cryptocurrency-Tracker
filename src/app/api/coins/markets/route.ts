import { NextResponse } from "next/server";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";
import { CoinGeckoError } from "@/lib/coingecko/client";
import { getMarketsWithExtras } from "@/lib/coingecko/cache";

export async function GET(request: Request) {
  try {
    await verifyAuthRequest(request);

    const { searchParams } = new URL(request.url);
    const idsParam = searchParams.get("extraIds") ?? "";
    const extraIds = idsParam
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    const result = await getMarketsWithExtras(extraIds);

    return NextResponse.json({
      coins: [...result.data.top250, ...result.data.extra],
      top250: result.data.top250,
      extra: result.data.extra,
      lastUpdated: result.lastUpdated,
      stale: result.stale,
      error: result.error,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof CoinGeckoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/coins/markets error:", err);
    return NextResponse.json(
      { error: "Failed to load market data." },
      { status: 500 }
    );
  }
}
