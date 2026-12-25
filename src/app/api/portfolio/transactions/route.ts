import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";
import { validateTransactionsForCoin } from "@/lib/calculations/portfolio";
import { transactionInputSchema } from "@/lib/validation/schemas";
import type { Transaction } from "@/lib/types";

function mapDocToTransaction(
  id: string,
  data: FirebaseFirestore.DocumentData
): Transaction {
  return {
    id,
    coinId: String(data.coinId ?? ""),
    coinSymbol: String(data.coinSymbol ?? ""),
    coinName: String(data.coinName ?? ""),
    coinImage: String(data.coinImage ?? ""),
    type: data.type === "sell" ? "sell" : "buy",
    quantity: Number(data.quantity ?? 0),
    priceUsd: Number(data.priceUsd ?? 0),
    date: String(data.date ?? ""),
    notes: typeof data.notes === "string" ? data.notes : undefined,
    createdAt: String(data.createdAt ?? ""),
    updatedAt: String(data.updatedAt ?? ""),
  };
}

export async function GET(request: Request) {
  try {
    const user = await verifyAuthRequest(request);
    const db = getAdminDb();

    const snap = await db
      .collection("users")
      .doc(user.uid)
      .collection("transactions")
      .orderBy("date", "desc")
      .get();

    const transactions = snap.docs.map((doc) =>
      mapDocToTransaction(doc.id, doc.data())
    );

    return NextResponse.json({ transactions });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/portfolio/transactions error:", err);
    return NextResponse.json(
      { error: "Failed to load transactions." },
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

    const parsed = transactionInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid transaction input.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const db = getAdminDb();
    const txCol = db.collection("users").doc(user.uid).collection("transactions");

    const now = new Date().toISOString();
    const newDocRef = txCol.doc();

    // Run inside a Firestore transaction to prevent concurrent sell race conditions
    const created = await db.runTransaction(async (firestoreTx) => {
      const existingSnap = await firestoreTx.get(
        txCol.where("coinId", "==", input.coinId)
      );
      const existingTxs = existingSnap.docs.map((d) =>
        mapDocToTransaction(d.id, d.data())
      );

      const candidate: Transaction = {
        id: newDocRef.id,
        coinId: input.coinId,
        coinSymbol: input.coinSymbol.toLowerCase(),
        coinName: input.coinName,
        coinImage: input.coinImage,
        type: input.type,
        quantity: input.quantity,
        priceUsd: input.priceUsd,
        date: new Date(input.date).toISOString(),
        notes: input.notes?.trim() || "",
        createdAt: now,
        updatedAt: now,
      };

      const validation = validateTransactionsForCoin([...existingTxs, candidate]);
      if (!validation.valid) {
        throw new OversellValidationError(
          validation.error || "Cannot sell more than currently held."
        );
      }

      firestoreTx.set(newDocRef, {
        coinId: candidate.coinId,
        coinSymbol: candidate.coinSymbol,
        coinName: candidate.coinName,
        coinImage: candidate.coinImage,
        type: candidate.type,
        quantity: candidate.quantity,
        priceUsd: candidate.priceUsd,
        date: candidate.date,
        notes: candidate.notes,
        createdAt: candidate.createdAt,
        updatedAt: candidate.updatedAt,
      });

      return candidate;
    });

    return NextResponse.json({ transaction: created }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof OversellValidationError) {
      return NextResponse.json({ error: err.message }, { status: 400 });
    }
    console.error("POST /api/portfolio/transactions error:", err);
    return NextResponse.json(
      { error: "Failed to save transaction." },
      { status: 500 }
    );
  }
}

class OversellValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "OversellValidationError";
  }
}
