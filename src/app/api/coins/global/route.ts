import { NextResponse } from "next/server";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";
import { CoinGeckoError } from "@/lib/coingecko/client";
import { getGlobalMarketData } from "@/lib/coingecko/cache";

export async function GET(request: Request) {
  try {
    await verifyAuthRequest(request);
    const result = await getGlobalMarketData();
    return NextResponse.json(result);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof CoinGeckoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/coins/global error:", err);
    return NextResponse.json(
      { error: "Failed to load global market statistics." },
      { status: 500 }
    );
  }
}
