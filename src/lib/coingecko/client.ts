import { FieldValue } from "firebase-admin/firestore";
import { getAdminDb, isFirebaseAdminConfigured } from "@/lib/firebase/admin";

const COINGECKO_BASE_URL = "https://api.coingecko.com/api/v3";
const MONTHLY_QUOTA_LIMIT = 10000;
const MONTHLY_SAFETY_CAP = 9950;

export class CoinGeckoError extends Error {
  status: number;
  isRateLimited: boolean;

  constructor(message: string, status: number, isRateLimited = false) {
    super(message);
    this.name = "CoinGeckoError";
    this.status = status;
    this.isRateLimited = isRateLimited;
  }
}

export function getCurrentMonthKey(date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  return `${year}-${month}`;
}

export interface MonthlyApiUsage {
  month: string;
  count: number;
  limit: number;
  lastCallAt: string | null;
  byEndpoint: Record<string, number>;
}

export async function getMonthlyApiUsage(): Promise<MonthlyApiUsage> {
  const month = getCurrentMonthKey();
  if (!isFirebaseAdminConfigured()) {
    return { month, count: 0, limit: MONTHLY_QUOTA_LIMIT, lastCallAt: null, byEndpoint: {} };
  }

  const db = getAdminDb();
  const snap = await db.collection("cache").doc(`api_usage_${month}`).get();
  if (!snap.exists) {
    return { month, count: 0, limit: MONTHLY_QUOTA_LIMIT, lastCallAt: null, byEndpoint: {} };
  }

  const data = snap.data() ?? {};
  return {
    month,
    count: typeof data.count === "number" ? data.count : 0,
    limit: MONTHLY_QUOTA_LIMIT,
    lastCallAt: typeof data.lastCallAt === "string" ? data.lastCallAt : null,
    byEndpoint:
      typeof data.byEndpoint === "object" && data.byEndpoint !== null
        ? (data.byEndpoint as Record<string, number>)
        : {},
  };
}

async function incrementMonthlyApiCounter(endpointKey: string): Promise<void> {
  if (!isFirebaseAdminConfigured()) return;

  const month = getCurrentMonthKey();
  const safeKey = endpointKey.replace(/[^a-zA-Z0-9_-]/g, "_");
  const db = getAdminDb();
  const docRef = db.collection("cache").doc(`api_usage_${month}`);

  try {
    await docRef.set(
      {
        month,
        count: FieldValue.increment(1),
        lastCallAt: new Date().toISOString(),
        byEndpoint: {
          [safeKey]: FieldValue.increment(1),
        },
      },
      { merge: true }
    );
  } catch (err) {
    console.error("Failed to increment CoinGecko API usage counter:", err);
  }
}

export async function fetchCoinGecko<T>(
  path: string,
  params: Record<string, string | number | boolean | undefined>,
  endpointKey: string
): Promise<T> {
  if (typeof window !== "undefined") {
    throw new Error("CoinGecko API must only be called from server routes.");
  }

  const apiKey = process.env.COINGECKO_API_KEY?.trim();
  if (!apiKey) {
    throw new CoinGeckoError(
      "COINGECKO_API_KEY is not configured on the server.",
      503
    );
  }

  // Enforce monthly safety cap before spending another call
  const usage = await getMonthlyApiUsage();
  if (usage.count >= MONTHLY_SAFETY_CAP) {
    throw new CoinGeckoError(
      `Monthly CoinGecko Demo quota safety cap reached (${usage.count}/${MONTHLY_QUOTA_LIMIT}). Serving cached data.`,
      429,
      true
    );
  }

  const url = new URL(`${COINGECKO_BASE_URL}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }

  // Every outbound request (including 4xx/5xx) counts toward CoinGecko's monthly quota
  await incrementMonthlyApiCounter(endpointKey);

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);

  try {
    const res = await fetch(url.toString(), {
      method: "GET",
      headers: {
        accept: "application/json",
        "x-cg-demo-api-key": apiKey,
      },
      cache: "no-store",
      signal: controller.signal,
    });

    if (res.status === 429) {
      throw new CoinGeckoError(
        "CoinGecko rate limit reached (429). Showing cached data.",
        429,
        true
      );
    }

    if (!res.ok) {
      const bodyText = await res.text().catch(() => "");
      throw new CoinGeckoError(
        `CoinGecko API error (${res.status}): ${bodyText.slice(0, 160) || res.statusText}`,
        res.status
      );
    }

    return (await res.json()) as T;
  } catch (err) {
    if (err instanceof CoinGeckoError) throw err;
    if (err instanceof Error && err.name === "AbortError") {
      throw new CoinGeckoError("CoinGecko request timed out.", 504);
    }
    throw new CoinGeckoError(
      err instanceof Error ? err.message : "Failed to reach CoinGecko API.",
      502
    );
  } finally {
    clearTimeout(timeout);
  }
}
