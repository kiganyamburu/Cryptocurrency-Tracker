import { Newspaper } from "lucide-react";
import { EmptyState } from "@/components/ui/EmptyState";

export default function NewsPage() {
  return (
    <div className="space-y-6">
      <EmptyState
        icon={<Newspaper className="h-6 w-6" />}
        title="Crypto News Feed Coming in Phase 5"
        description="Aggregated RSS headlines from CoinDesk, Cointelegraph, and Decrypt with coin filtering and 15-minute caching will be implemented in Phase 5."
      />
    </div>
  );
}
