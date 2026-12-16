import { NextResponse } from "next/server";
import { getAdminDb } from "@/lib/firebase/admin";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";
import { alertInputSchema } from "@/lib/validation/schemas";
import type { AppNotification, PriceAlert } from "@/lib/types";

const MAX_ALERTS_PER_USER = 50;

function mapDocToAlert(
  id: string,
  d: FirebaseFirestore.DocumentData
): PriceAlert {
  return {
    id,
    coinId: String(d.coinId ?? ""),
    coinSymbol: String(d.coinSymbol ?? ""),
    coinName: String(d.coinName ?? ""),
    coinImage: String(d.coinImage ?? ""),
    condition: d.condition === "below" ? "below" : "above",
    targetPrice: Number(d.targetPrice ?? 0),
    status: d.status === "triggered" ? "triggered" : "active",
    createdAt: String(d.createdAt ?? ""),
    triggeredAt: typeof d.triggeredAt === "string" ? d.triggeredAt : null,
    triggeredPrice:
      typeof d.triggeredPrice === "number" ? d.triggeredPrice : null,
  };
}

function mapDocToNotification(
  id: string,
  d: FirebaseFirestore.DocumentData
): AppNotification {
  return {
    id,
    alertId: String(d.alertId ?? ""),
    coinId: String(d.coinId ?? ""),
    coinSymbol: String(d.coinSymbol ?? ""),
    coinName: String(d.coinName ?? ""),
    condition: d.condition === "below" ? "below" : "above",
    targetPrice: Number(d.targetPrice ?? 0),
    triggeredPrice: Number(d.triggeredPrice ?? 0),
    message: String(d.message ?? ""),
    read: Boolean(d.read),
    createdAt: String(d.createdAt ?? ""),
  };
}

export async function GET(request: Request) {
  try {
    const user = await verifyAuthRequest(request);
    const db = getAdminDb();
    const userDoc = db.collection("users").doc(user.uid);

    const [alertsSnap, notifSnap] = await Promise.all([
      userDoc.collection("alerts").orderBy("createdAt", "desc").get(),
      userDoc
        .collection("notifications")
        .orderBy("createdAt", "desc")
        .limit(50)
        .get(),
    ]);

    const alerts = alertsSnap.docs.map((doc) =>
      mapDocToAlert(doc.id, doc.data())
    );
    const notifications = notifSnap.docs.map((doc) =>
      mapDocToNotification(doc.id, doc.data())
    );

    return NextResponse.json({ alerts, notifications });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/alerts error:", err);
    return NextResponse.json(
      { error: "Failed to load price alerts." },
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

    const parsed = alertInputSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Invalid alert input.",
          issues: parsed.error.issues,
        },
        { status: 400 }
      );
    }

    const db = getAdminDb();
    const alertsCol = db.collection("users").doc(user.uid).collection("alerts");

    const countSnap = await alertsCol.count().get();
    if (countSnap.data().count >= MAX_ALERTS_PER_USER) {
      return NextResponse.json(
        {
          error: `You can have up to ${MAX_ALERTS_PER_USER} price alerts. Delete an older alert first.`,
        },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const now = new Date().toISOString();
    const docRef = alertsCol.doc();

    const alert: PriceAlert = {
      id: docRef.id,
      coinId: input.coinId,
      coinSymbol: input.coinSymbol.toLowerCase(),
      coinName: input.coinName,
      coinImage: input.coinImage,
      condition: input.condition,
      targetPrice: input.targetPrice,
      status: "active",
      createdAt: now,
      triggeredAt: null,
      triggeredPrice: null,
    };

    await docRef.set({
      coinId: alert.coinId,
      coinSymbol: alert.coinSymbol,
      coinName: alert.coinName,
      coinImage: alert.coinImage,
      condition: alert.condition,
      targetPrice: alert.targetPrice,
      status: alert.status,
      createdAt: alert.createdAt,
      triggeredAt: null,
      triggeredPrice: null,
    });

    return NextResponse.json({ alert }, { status: 201 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("POST /api/alerts error:", err);
    return NextResponse.json(
      { error: "Failed to create price alert." },
      { status: 500 }
    );
  }
}
