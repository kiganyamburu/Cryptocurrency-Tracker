import { Bell } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export default function AlertsPage() {
  return (
    <div className="space-y-6">
      <EmptyState
        icon={<Bell className="h-6 w-6" />}
        title="Price Alerts Coming in Phase 4"
        description="Above/below price alerts, scheduled checking via /api/cron/check-alerts, re-arming, and in-app + browser notifications will be implemented in Phase 4."
      />
    </div>
  );
}
