import { timingSafeEqual } from "crypto";
import type { AlertCondition } from "@/lib/types";
import { formatUsd } from "@/lib/format";

export function shouldTriggerAlert(
  condition: AlertCondition,
  targetPrice: number,
  currentPrice: number | null | undefined
): boolean {
  if (
    currentPrice === null ||
    currentPrice === undefined ||
    !Number.isFinite(currentPrice) ||
    currentPrice <= 0 ||
    !Number.isFinite(targetPrice) ||
    targetPrice <= 0
  ) {
    return false;
  }

  if (condition === "above") {
    return currentPrice >= targetPrice;
  }
  return currentPrice <= targetPrice;
}

export function formatAlertNotificationMessage(params: {
  coinName: string;
  coinSymbol: string;
  condition: AlertCondition;
  targetPrice: number;
  triggeredPrice: number;
}): string {
  const dir = params.condition === "above" ? "rose above" : "dropped below";
  return `${params.coinName} (${params.coinSymbol.toUpperCase()}) ${dir} ${formatUsd(
    params.targetPrice
  )} — now at ${formatUsd(params.triggeredPrice)}.`;
}

export function verifyCronSecret(
  authHeader: string | null,
  expectedSecret: string | undefined
): boolean {
  const trimmedExpected = expectedSecret?.trim();
  if (!trimmedExpected || !authHeader || !authHeader.startsWith("Bearer ")) {
    return false;
  }
  const provided = authHeader.slice(7).trim();
  if (!provided) return false;

  const a = Buffer.from(provided, "utf8");
  const b = Buffer.from(trimmedExpected, "utf8");
  if (a.length !== b.length) return false;

  return timingSafeEqual(a, b);
}
