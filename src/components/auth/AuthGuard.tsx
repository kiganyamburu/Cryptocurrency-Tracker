"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export function AuthGuard({ children }: { children: ReactNode }) {
  const { user, loading, isConfigured } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!loading && (!isConfigured || !user)) {
      const next = pathname && pathname !== "/" ? `?next=${encodeURIComponent(pathname)}` : "";
      router.replace(`/login${next}`);
    }
  }, [loading, isConfigured, user, pathname, router]);

  if (loading || !user) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 px-4 dark:bg-slate-950">
        <Loader2
          className="h-7 w-7 animate-spin text-indigo-600 dark:text-indigo-400"
          aria-hidden="true"
        />
        <p className="text-sm text-slate-600 dark:text-slate-400">
          {loading ? "Checking your session..." : "Redirecting to sign in..."}
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
