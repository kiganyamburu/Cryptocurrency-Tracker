import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";
import { validateTransactionsForCoin } from "@/lib/calculations/portfolio";
import { transactionInputSchema } from "@/lib/validation/schemas";
import type { Transaction } from "@/lib/types";

class ValidationFailureError extends Error {
  status: number;
  constructor(message: string, status = 400) {
    super(message);
    this.name = "ValidationFailureError";
    this.status = status;
  }
}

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

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyAuthRequest(request);
    const { id } = await context.params;
    if (!id || id.length > 128) {
      return NextResponse.json({ error: "Invalid transaction ID." }, { status: 400 });
    }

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
    const docRef = txCol.doc(id);

    const updated = await db.runTransaction(async (firestoreTx) => {
      const targetSnap = await firestoreTx.get(docRef);
      if (!targetSnap.exists) {
        throw new ValidationFailureError("Transaction not found.", 404);
      }

      const existingTarget = mapDocToTransaction(targetSnap.id, targetSnap.data()!);
      const now = new Date().toISOString();

      const nextTx: Transaction = {
        id,
        coinId: input.coinId,
        coinSymbol: input.coinSymbol.toLowerCase(),
        coinName: input.coinName,
        coinImage: input.coinImage,
        type: input.type,
        quantity: input.quantity,
        priceUsd: input.priceUsd,
        date: new Date(input.date).toISOString(),
        notes: input.notes?.trim() || "",
        createdAt: existingTarget.createdAt || now,
        updatedAt: now,
      };

      // Validate the affected coin(s)
      const affectedCoinIds = Array.from(
        new Set([existingTarget.coinId, nextTx.coinId])
      );

      for (const coinId of affectedCoinIds) {
        const snap = await firestoreTx.get(txCol.where("coinId", "==", coinId));
        const list = snap.docs
          .map((d) => mapDocToTransaction(d.id, d.data()))
          .filter((t) => t.id !== id);
        if (coinId === nextTx.coinId) {
          list.push(nextTx);
        }
        const validation = validateTransactionsForCoin(list);
        if (!validation.valid) {
          throw new ValidationFailureError(
            validation.error ||
              "This edit would cause a negative holding balance.",
            400
          );
        }
      }

      firestoreTx.set(docRef, {
        coinId: nextTx.coinId,
        coinSymbol: nextTx.coinSymbol,
        coinName: nextTx.coinName,
        coinImage: nextTx.coinImage,
        type: nextTx.type,
        quantity: nextTx.quantity,
        priceUsd: nextTx.priceUsd,
        date: nextTx.date,
        notes: nextTx.notes,
        createdAt: nextTx.createdAt,
        updatedAt: nextTx.updatedAt,
      });

      return nextTx;
    });

    return NextResponse.json({ transaction: updated });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof ValidationFailureError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/portfolio/transactions/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update transaction." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyAuthRequest(request);
    const { id } = await context.params;
    if (!id || id.length > 128) {
      return NextResponse.json({ error: "Invalid transaction ID." }, { status: 400 });
    }

    const db = getAdminDb();
    const txCol = db.collection("users").doc(user.uid).collection("transactions");
    const docRef = txCol.doc(id);

    await db.runTransaction(async (firestoreTx) => {
      const targetSnap = await firestoreTx.get(docRef);
      if (!targetSnap.exists) {
        throw new ValidationFailureError("Transaction not found.", 404);
      }

      const target = mapDocToTransaction(targetSnap.id, targetSnap.data()!);
      const coinSnap = await firestoreTx.get(
        txCol.where("coinId", "==", target.coinId)
      );
      const remaining = coinSnap.docs
        .map((d) => mapDocToTransaction(d.id, d.data()))
        .filter((t) => t.id !== id);

      const validation = validateTransactionsForCoin(remaining);
      if (!validation.valid) {
        throw new ValidationFailureError(
          validation.error ||
            "Cannot delete this buy transaction because later sells depend on it.",
          400
        );
      }

      firestoreTx.delete(docRef);
    });

    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    if (err instanceof ValidationFailureError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("DELETE /api/portfolio/transactions/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete transaction." },
      { status: 500 }
    );
  }
}
