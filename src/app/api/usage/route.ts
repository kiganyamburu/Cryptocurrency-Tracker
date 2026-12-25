import { NextResponse } from "next/server";
import { AuthError, verifyAuthRequest } from "@/lib/firebase/auth-server";
import { getMonthlyApiUsage } from "@/lib/coingecko/client";

export async function GET(request: Request) {
  try {
    await verifyAuthRequest(request);
    const usage = await getMonthlyApiUsage();
    return NextResponse.json(usage);
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.message }, { status: err.status });
    }
    console.error("GET /api/usage error:", err);
    return NextResponse.json(
      { error: "Failed to fetch API usage." },
      { status: 500 }
    );
  }
}
