"use client";

import { BellRing, Check, CheckCheck, Trash2 } from "lucide-react";
import { useNotifications } from "@/contexts/NotificationsContext";
import { formatRelativeTime } from "@/lib/format";

export function NotificationPanel() {
  const {
    notifications,
    unreadCount,
    browserPermission,
    browserNotifEnabled,
    toggleBrowserNotifications,
    sendTestBrowserNotification,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  return (
    <div className="space-y-4">
      {/* Browser Notifications Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-400">
              <BellRing className="h-4 w-4" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
                Browser Desktop Notifications
              </h3>
              <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                Receive instant browser popups when an alert triggers while this
                app is open.
              </p>
              {browserPermission === "denied" && (
                <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">
                  Notifications are blocked in your browser site settings. Allow
                  them in the address bar to enable.
                </p>
              )}
              {browserPermission === "unsupported" && (
                <p className="mt-1 text-xs text-slate-500">
                  This browser does not support desktop notifications.
                </p>
              )}
            </div>
          </div>

          <div className="flex shrink-0 items-center gap-2">
            {browserNotifEnabled && (
              <button
                type="button"
                onClick={sendTestBrowserNotification}
                className="rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                Test
              </button>
            )}
            <button
              type="button"
              disabled={
                browserPermission === "denied" ||
                browserPermission === "unsupported"
              }
              onClick={() => void toggleBrowserNotifications()}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                browserNotifEnabled
                  ? "bg-emerald-600 text-white hover:bg-emerald-500"
                  : "bg-indigo-600 text-white hover:bg-indigo-500"
              }`}
            >
              {browserNotifEnabled ? "Enabled" : "Enable"}
            </button>
          </div>
        </div>
      </div>

      {/* In-App Notifications History */}
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-base font-semibold text-slate-900 dark:text-white">
              Notification History
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {unreadCount > 0 ? `${unreadCount} unread` : "All caught up"}
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              type="button"
              onClick={() => void markAllAsRead()}
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-500 dark:text-indigo-400"
            >
              <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Mark all read</span>
            </button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="px-5 py-10 text-center text-sm text-slate-500 dark:text-slate-400">
            No triggered notifications yet. When a price alert fires, it will
            appear here in real time.
          </div>
        ) : (
          <ul className="divide-y divide-slate-200 dark:divide-slate-800">
            {notifications.map((n) => (
              <li
                key={n.id}
                className={`flex items-start justify-between gap-3 px-5 py-3.5 ${
                  n.read
                    ? "bg-white dark:bg-slate-900"
                    : "bg-indigo-50/40 dark:bg-indigo-950/25"
                }`}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {!n.read && (
                      <span
                        className="h-2 w-2 shrink-0 rounded-full bg-indigo-600 dark:bg-indigo-400"
                        aria-label="Unread"
                      />
                    )}
                    <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                      {n.message}
                    </p>
                  </div>
                  <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                    {formatRelativeTime(n.createdAt)} ·{" "}
                    {new Date(n.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => void markAsRead(n.id)}
                      aria-label="Mark notification as read"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-emerald-600 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-emerald-400"
                    >
                      <Check className="h-4 w-4" aria-hidden="true" />
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void deleteNotification(n.id)}
                    aria-label="Delete notification"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/50 dark:hover:text-rose-400"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
