import { NextResponse } from "next/server";
import { z } from "zod";
import { getAdminDb } from "@/lib/firebase/admin";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";
import type { PriceAlert } from "@/lib/types";

const patchAlertSchema = z.union([
  z.object({
    action: z.literal("rearm"),
  }),
  z.object({
    condition: z.enum(["above", "below"]).optional(),
    targetPrice: z
      .number({ message: "Target price must be a valid number." })
      .positive("Target price must be greater than 0.")
      .finite()
      .optional(),
    rearm: z.boolean().optional(),
  }),
]);

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await verifyAuthRequest(request);
    const { id } = await context.params;
    if (!id || id.length > 128) {
      return NextResponse.json({ error: "Invalid alert ID." }, { status: 400 });
    }

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json({ error: "Invalid JSON payload." }, { status: 400 });
    }

    const parsed = patchAlertSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid alert update." },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const docRef = db
      .collection("users")
      .doc(user.uid)
      .collection("alerts")
      .doc(id);

    const snap = await docRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Alert not found." }, { status: 404 });
    }

    const existing = snap.data()!;
    const updates: Record<string, unknown> = {};

    if ("action" in parsed.data && parsed.data.action === "rearm") {
      updates.status = "active";
      updates.triggeredAt = null;
      updates.triggeredPrice = null;
    } else if (!("action" in parsed.data)) {
      if (parsed.data.condition !== undefined) {
        updates.condition = parsed.data.condition;
      }
      if (parsed.data.targetPrice !== undefined) {
        updates.targetPrice = parsed.data.targetPrice;
      }
      if (parsed.data.rearm) {
        updates.status = "active";
        updates.triggeredAt = null;
        updates.triggeredPrice = null;
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "No valid fields to update." },
        { status: 400 }
      );
    }

    await docRef.update(updates);
    const merged = { ...existing, ...updates };

    const alert: PriceAlert = {
      id,
      coinId: String(merged.coinId ?? ""),
      coinSymbol: String(merged.coinSymbol ?? ""),
      coinName: String(merged.coinName ?? ""),
      coinImage: String(merged.coinImage ?? ""),
      condition: merged.condition === "below" ? "below" : "above",
      targetPrice: Number(merged.targetPrice ?? 0),
      status: merged.status === "triggered" ? "triggered" : "active",
      createdAt: String(merged.createdAt ?? ""),
      triggeredAt:
        typeof merged.triggeredAt === "string" ? merged.triggeredAt : null,
      triggeredPrice:
        typeof merged.triggeredPrice === "number" ? merged.triggeredPrice : null,
    };

    return NextResponse.json({ alert });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("PATCH /api/alerts/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to update alert." },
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
      return NextResponse.json({ error: "Invalid alert ID." }, { status: 400 });
    }

    const db = getAdminDb();
    const docRef = db
      .collection("users")
      .doc(user.uid)
      .collection("alerts")
      .doc(id);

    const snap = await docRef.get();
    if (!snap.exists) {
      return NextResponse.json({ error: "Alert not found." }, { status: 404 });
    }

    await docRef.delete();
    return NextResponse.json({ deleted: true, id });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("DELETE /api/alerts/[id] error:", err);
    return NextResponse.json(
      { error: "Failed to delete alert." },
      { status: 500 }
    );
  }
}
