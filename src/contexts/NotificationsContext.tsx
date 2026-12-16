"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  collection,
  limit,
  onSnapshot,
  orderBy,
  query,
} from "firebase/firestore";
import { getFirebaseDb } from "@/lib/firebase/client";
import { useAuth } from "@/contexts/AuthContext";
import type { AppNotification } from "@/lib/types";

type BrowserPermissionState = NotificationPermission | "unsupported";

interface NotificationsContextValue {
  notifications: AppNotification[];
  unreadCount: number;
  loading: boolean;
  browserPermission: BrowserPermissionState;
  browserNotifEnabled: boolean;
  toggleBrowserNotifications: () => Promise<void>;
  sendTestBrowserNotification: () => void;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  deleteNotification: (id: string) => Promise<void>;
  latestToast: AppNotification | null;
  dismissToast: () => void;
}

const BROWSER_PREF_KEY = "crypto-tracker-browser-notifs";
const prefListeners = new Set<() => void>();

function notifyPrefListeners() {
  for (const fn of prefListeners) fn();
}

function subscribePref(cb: () => void): () => void {
  prefListeners.add(cb);
  return () => {
    prefListeners.delete(cb);
  };
}

function getPrefSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(BROWSER_PREF_KEY) === "true";
  } catch {
    return false;
  }
}

function getServerPrefSnapshot(): boolean {
  return false;
}

function readBrowserPermission(): BrowserPermissionState {
  if (typeof window === "undefined" || !("Notification" in window)) {
    return "unsupported";
  }
  return window.Notification.permission;
}

const NotificationsContext = createContext<
  NotificationsContextValue | undefined
>(undefined);

export function NotificationsProvider({ children }: { children: ReactNode }) {
  const { user, authFetch } = useAuth();
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [latestToast, setLatestToast] = useState<AppNotification | null>(null);
  const [permissionOverride, setPermissionOverride] =
    useState<BrowserPermissionState | null>(null);

  const prefEnabled = useSyncExternalStore(
    subscribePref,
    getPrefSnapshot,
    getServerPrefSnapshot
  );

  const browserPermission: BrowserPermissionState =
    permissionOverride ?? readBrowserPermission();
  const browserNotifEnabled =
    prefEnabled && browserPermission === "granted";

  const browserNotifEnabledRef = useRef(browserNotifEnabled);
  useEffect(() => {
    browserNotifEnabledRef.current = browserNotifEnabled;
  }, [browserNotifEnabled]);

  const seenIdsRef = useRef<Set<string>>(new Set());
  const initializedRef = useRef(false);

  useEffect(() => {
    if (!user) return;
    const db = getFirebaseDb();
    if (!db) return;

    seenIdsRef.current = new Set();
    initializedRef.current = false;

    const notifQuery = query(
      collection(db, "users", user.uid, "notifications"),
      orderBy("createdAt", "desc"),
      limit(30)
    );

    const unsubscribe = onSnapshot(
      notifQuery,
      (snap) => {
        const list: AppNotification[] = snap.docs.map((doc) => {
          const d = doc.data();
          return {
            id: doc.id,
            alertId: String(d.alertId ?? ""),
            coinId: String(d.coinId ?? ""),
            coinSymbol: String(d.coinSymbol ?? ""),
            coinName: String(d.coinName ?? ""),
            condition: d.condition === "below" ? "below" : "above",
            targetPrice: Number(d.targetPrice ?? 0),
            triggeredPrice: Number(d.triggeredPrice ?? 0),
            message: String(d.message ?? ""),
            read: Boolean(d.read),
            createdAt: String(d.createdAt ?? ""),
          };
        });

        if (!initializedRef.current) {
          for (const item of list) {
            seenIdsRef.current.add(item.id);
          }
          initializedRef.current = true;
        } else {
          // Detect genuinely new unread notifications arriving while app is open
          const newlyAdded = list.filter(
            (item) => !item.read && !seenIdsRef.current.has(item.id)
          );
          for (const item of newlyAdded) {
            seenIdsRef.current.add(item.id);
            setLatestToast(item);

            if (
              browserNotifEnabledRef.current &&
              typeof window !== "undefined" &&
              "Notification" in window &&
              window.Notification.permission === "granted"
            ) {
              try {
                new window.Notification(
                  `Price Alert: ${item.coinName} (${item.coinSymbol.toUpperCase()})`,
                  {
                    body: item.message,
                    tag: item.id,
                  }
                );
              } catch {
                // Ignore browser notification errors in restricted contexts
              }
            }
          }
        }

        setNotifications(list);
        setLoading(false);
      },
      () => {
        // Fallback to authenticated server route if client Firestore listener fails
        authFetch("/api/alerts")
          .then((res) => (res.ok ? res.json() : null))
          .then((json) => {
            if (json && Array.isArray(json.notifications)) {
              setNotifications(json.notifications);
            }
          })
          .catch(() => {})
          .finally(() => setLoading(false));
      }
    );

    return () => unsubscribe();
  }, [user, authFetch]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read).length,
    [notifications]
  );

  const toggleBrowserNotifications = useCallback(async () => {
    if (typeof window === "undefined" || !("Notification" in window)) {
      setPermissionOverride("unsupported");
      return;
    }

    if (browserNotifEnabled) {
      try {
        window.localStorage.setItem(BROWSER_PREF_KEY, "false");
      } catch {
        // Ignore storage errors
      }
      notifyPrefListeners();
      return;
    }

    let perm = window.Notification.permission;
    if (perm === "default") {
      perm = await window.Notification.requestPermission();
    }
    setPermissionOverride(perm);

    if (perm === "granted") {
      try {
        window.localStorage.setItem(BROWSER_PREF_KEY, "true");
      } catch {
        // Ignore storage errors
      }
      notifyPrefListeners();
    }
  }, [browserNotifEnabled]);

  const sendTestBrowserNotification = useCallback(() => {
    if (
      typeof window === "undefined" ||
      !("Notification" in window) ||
      window.Notification.permission !== "granted"
    ) {
      return;
    }
    new window.Notification("Cryptocurrency Tracker", {
      body: "Browser notifications are active while this tab is open.",
      tag: "crypto-tracker-test",
    });
  }, []);

  const markAsRead = useCallback(
    async (id: string) => {
      setNotifications((prev) =>
        prev.map((n) => (n.id === id ? { ...n, read: true } : n))
      );
      await authFetch(`/api/notifications/${encodeURIComponent(id)}`, {
        method: "PATCH",
      });
    },
    [authFetch]
  );

  const markAllAsRead = useCallback(async () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
    await authFetch("/api/notifications/mark-all-read", {
      method: "PATCH",
    });
  }, [authFetch]);

  const deleteNotification = useCallback(
    async (id: string) => {
      setNotifications((prev) => prev.filter((n) => n.id !== id));
      await authFetch(`/api/notifications/${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
    },
    [authFetch]
  );

  const dismissToast = useCallback(() => {
    setLatestToast(null);
  }, []);

  return (
    <NotificationsContext.Provider
      value={{
        notifications,
        unreadCount,
        loading,
        browserPermission,
        browserNotifEnabled,
        toggleBrowserNotifications,
        sendTestBrowserNotification,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        latestToast,
        dismissToast,
      }}
    >
      {children}
    </NotificationsContext.Provider>
  );
}

export function useNotifications(): NotificationsContextValue {
  const ctx = useContext(NotificationsContext);
  if (!ctx) {
    throw new Error(
      "useNotifications must be used within a NotificationsProvider"
    );
  }
  return ctx;
}
