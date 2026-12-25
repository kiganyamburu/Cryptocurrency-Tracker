"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/contexts/AuthContext";

export default function HomePage() {
  const { user, loading } = useAuth();
  const router = useRouter();

  useEffect(() => {
    if (!loading) {
      router.replace(user ? "/portfolio" : "/login");
    }
  }, [loading, user, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-50 dark:bg-slate-950">
      <Loader2
        className="h-7 w-7 animate-spin text-indigo-600 dark:text-indigo-400"
        aria-hidden="true"
      />
      <p className="text-sm text-slate-600 dark:text-slate-400">
        Loading Cryptocurrency Tracker...
      </p>
    </div>
  );
}
