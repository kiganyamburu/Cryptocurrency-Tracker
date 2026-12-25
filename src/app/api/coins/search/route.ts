import { NextResponse } from "next/server";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";
import { CoinGeckoError } from "@/lib/coingecko/client";
import { searchCoins } from "@/lib/coingecko/cache";

export async function GET(request: Request) {
  try {
    await verifyAuthRequest(request);

    const { searchParams } = new URL(request.url);
    const q = (searchParams.get("q") ?? "").slice(0, 60);
    const remote = searchParams.get("remote") === "true";

    const data = await searchCoins(q, remote);
    return NextResponse.json(data);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof CoinGeckoError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/coins/search error:", err);
    return NextResponse.json(
      { error: "Failed to search coins." },
      { status: 500 }
    );
  }
}
