import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";
import { watchlistInputSchema } from "@/lib/validation/schemas";

export interface WatchlistEntry {
  coinId: string;
  coinSymbol: string;
  coinName: string;
  coinImage: string;
  addedAt: string;
}

export async function GET(request: Request) {
  try {
    const user = await verifyAuthRequest(request);
    const db = getAdminDb();

    const snap = await db
      .collection("users")
      .doc(user.uid)
      .collection("watchlist")
      .orderBy("addedAt", "desc")
      .get();

    const items: WatchlistEntry[] = snap.docs.map((doc) => {
      const d = doc.data();
      return {
        coinId: doc.id,
        coinSymbol: String(d.coinSymbol ?? ""),
        coinName: String(d.coinName ?? ""),
        coinImage: String(d.coinImage ?? ""),
        addedAt: String(d.addedAt ?? ""),
      };
    });

    return NextResponse.json({ watchlist: items });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/watchlist error:", err);
    return NextResponse.json(
      { error: "Failed to load watchlist." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const user = await verifyAuthRequest(request);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const parsed = watchlistInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid watchlist input." },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = getAdminDb();
    const addedAt = new Date().toISOString();

    const entry: WatchlistEntry = {
      coinId: input.coinId,
      coinSymbol: input.coinSymbol.toLowerCase(),
      coinName: input.coinName,
      coinImage: input.coinImage,
      addedAt,
    };

    await db
      .collection("users")
      .doc(user.uid)
      .collection("watchlist")
      .doc(input.coinId)
      .set(entry);

    return NextResponse.json({ item: entry }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/watchlist error:", err);
    return NextResponse.json(
      { error: "Failed to add coin to watchlist." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await verifyAuthRequest(request);
    const { searchParams } = new URL(request.url);
    const coinId = (searchParams.get("coinId") ?? "").trim().toLowerCase();

    if (!coinId || !/^[a-z0-9-]+$/.test(coinId) || coinId.length > 100) {
      return NextResponse.json({ error: "Invalid coinId." }, { status: 400 });
    }

    const db = getAdminDb();
    await db
      .collection("users")
      .doc(user.uid)
      .collection("watchlist")
      .doc(coinId)
      .delete();

    return NextResponse.json({ deleted: true, coinId });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("DELETE /api/watchlist error:", err);
    return NextResponse.json(
      { error: "Failed to remove coin from watchlist." },
      { status: 500 }
    );
  }
}
