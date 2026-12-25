import { NextResponse } from "next/server";
import { isFirebaseAdminConfigured } from "@/lib/firebase/admin";

export async function GET() {
  const firebaseClientConfigured = Boolean(
    process.env.NEXT_PUBLIC_FIREBASE_API_KEY &&
      process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN &&
      process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID &&
      process.env.NEXT_PUBLIC_FIREBASE_APP_ID
  );

  return NextResponse.json({
    status: "ok",
    timestamp: new Date().toISOString(),
    config: {
      firebaseClient: firebaseClientConfigured,
      firebaseAdmin: isFirebaseAdminConfigured(),
      coingecko: Boolean(process.env.COINGECKO_API_KEY),
      cronSecret: Boolean(process.env.CRON_SECRET),
    },
  });
}
