import { NextResponse } from "next/server";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";
import { filterNewsByCoin, getMergedCryptoNews } from "@/lib/rss/feeds";

export async function GET(request: Request) {
  try {
    await verifyAuthRequest(request);

    const { searchParams } = new URL(request.url);
    const coin = (searchParams.get("coin") ?? "").trim().slice(0, 60);

    const result = await getMergedCryptoNews(false);
    const items = coin ? filterNewsByCoin(result.data, coin) : result.data;

    return NextResponse.json({
      items,
      totalCount: result.data.length,
      lastUpdated: result.lastUpdated,
      stale: result.stale,
      failedSources: result.failedSources,
      error: result.error,
    });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/news error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to load cryptocurrency news.",
      },
      { status: 502 }
    );
  }
}
