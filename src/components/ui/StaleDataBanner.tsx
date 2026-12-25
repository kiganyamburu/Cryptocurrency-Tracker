"use client";

import { formatRelativeTime } from "@/lib/format";
import { StatusBanner } from "./StatusBanner";

interface StaleDataBannerProps {
  stale: boolean;
  lastUpdated: string | null;
  error?: string;
}

export function StaleDataBanner({
  stale,
  lastUpdated,
  error,
}: StaleDataBannerProps) {
  if (!stale) return null;

  const formattedTime = lastUpdated
    ? `${formatRelativeTime(lastUpdated)} (${new Date(lastUpdated).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      })})`
    : "unknown time";

  return (
    <StatusBanner variant="warning" title="Showing cached market data">
      <span>
        Live refresh is temporarily unavailable
        {error ? ` (${error})` : ""}. Last updated {formattedTime}.
      </span>
    </StatusBanner>
  );
}
