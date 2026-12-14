import { NextResponse } from "next/server";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";
import { getMarketsWithExtras } from "@/lib/coingecko/cache";
import {
  formatAlertNotificationMessage,
  shouldTriggerAlert,
  verifyCronSecret,
} from "@/lib/alerts/evaluate";

async function handleCheckAlerts(request: Request) {
  const expectedSecret = process.env.CRON_SECRET?.trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: "CRON_SECRET is not configured on the server." },
      { status: 503 }
    );
  }

  const authHeader = request.headers.get("authorization");
  if (!verifyCronSecret(authHeader, expectedSecret)) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  if (!isFirebaseAdminConfigured()) {
    return NextResponse.json(
      { error: "Firebase Admin SDK is not configured." },
      { status: 503 }
    );
  }

  try {
    const db = getAdminDb();

    // Query all active alerts across all users.
    // Uses the indexed collection-group query when firestore.indexes.json is deployed,
    // and falls back to an unfiltered collectionGroup scan + in-memory status filter
    // if the single-field collection-group index has not been created yet.
    let activeDocs: FirebaseFirestore.QueryDocumentSnapshot[];
    try {
      const indexedSnap = await db
        .collectionGroup("alerts")
        .where("status", "==", "active")
        .get();
      activeDocs = indexedSnap.docs;
    } catch (queryErr) {
      const msg = queryErr instanceof Error ? queryErr.message : String(queryErr);
      if (msg.includes("FAILED_PRECONDITION") || msg.includes("index")) {
        const allAlertsSnap = await db.collectionGroup("alerts").get();
        activeDocs = allAlertsSnap.docs.filter(
          (doc) => doc.data()?.status === "active"
        );
      } else {
        throw queryErr;
      }
    }

    if (activeDocs.length === 0) {
      return NextResponse.json({
        ok: true,
        checked: 0,
        triggered: 0,
        skipped: 0,
        stale: false,
        timestamp: new Date().toISOString(),
      });
    }

    // Collect unique coinIds across all active alerts and share the 5-min Firestore price cache
    const coinIds = Array.from(
      new Set(
        activeDocs
          .map((d) => String(d.data().coinId ?? "").trim().toLowerCase())
          .filter(Boolean)
      )
    );

    const markets = await getMarketsWithExtras(coinIds);
    const now = new Date().toISOString();

    let triggered = 0;
    let skipped = 0;

    for (const alertDoc of activeDocs) {
      const data = alertDoc.data();
      const coinId = String(data.coinId ?? "").trim().toLowerCase();
      const condition = data.condition === "below" ? "below" : "above";
      const targetPrice = Number(data.targetPrice ?? 0);
      const market = markets.data.byId[coinId];

      if (!market || !Number.isFinite(market.current_price)) {
        skipped += 1;
        continue;
      }

      if (!shouldTriggerAlert(condition, targetPrice, market.current_price)) {
        continue;
      }

      const userDocRef = alertDoc.ref.parent.parent;
      if (!userDocRef) {
        skipped += 1;
        continue;
      }

      // Transaction ensures each alert triggers AT MOST ONCE even if two cron calls overlap
      const didTrigger = await db.runTransaction(async (tx) => {
        const freshSnap = await tx.get(alertDoc.ref);
        if (!freshSnap.exists || freshSnap.data()?.status !== "active") {
          return false;
        }

        const coinName = String(data.coinName || market.name || coinId);
        const coinSymbol = String(data.coinSymbol || market.symbol || coinId);
        const message = formatAlertNotificationMessage({
          coinName,
          coinSymbol,
          condition,
          targetPrice,
          triggeredPrice: market.current_price,
        });

        tx.update(alertDoc.ref, {
          status: "triggered",
          triggeredAt: now,
          triggeredPrice: market.current_price,
        });

        const notifRef = userDocRef.collection("notifications").doc();
        tx.set(notifRef, {
          alertId: alertDoc.id,
          coinId,
          coinSymbol: coinSymbol.toLowerCase(),
          coinName,
          condition,
          targetPrice,
          triggeredPrice: market.current_price,
          message,
          read: false,
          createdAt: now,
        });

        return true;
      });

      if (didTrigger) {
        triggered += 1;
      }
    }

    return NextResponse.json({
      ok: true,
      checked: activeDocs.length,
      triggered,
      skipped,
      stale: markets.stale,
      lastUpdated: markets.lastUpdated,
      timestamp: now,
    });
  } catch (err) {
    console.error("Cron /api/cron/check-alerts error:", err);
    return NextResponse.json(
      {
        error:
          err instanceof Error
            ? err.message
            : "Failed to evaluate price alerts.",
      },
      { status: 500 }
    );
  }
}

export async function GET(request: Request) {
  return handleCheckAlerts(request);
}

export async function POST(request: Request) {
  return handleCheckAlerts(request);
}
