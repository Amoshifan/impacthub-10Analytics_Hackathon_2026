"use client";

import React, { useEffect, useState } from "react";
import { WifiOff, RefreshCw, CheckCircle2 } from "lucide-react";
import {
  getPendingReportsCount,
  registerAutoSync,
  syncOfflineReports,
} from "@/lib/offline-queue";

export default function OfflineBanner() {
  const [isOnline, setIsOnline] = useState(true);
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [justSyncedMsg, setJustSyncedMsg] = useState<string | null>(null);

  const refreshCount = async () => {
    const count = await getPendingReportsCount();
    setPendingCount(count);
  };

  useEffect(() => {
    setIsOnline(navigator.onLine);
    refreshCount();

    const handleOnline = () => {
      setIsOnline(true);
      refreshCount();
    };
    const handleOffline = () => {
      setIsOnline(false);
      refreshCount();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const cleanupAutoSync = registerAutoSync((result) => {
      refreshCount();
      if (result.synced > 0) {
        setJustSyncedMsg(
          `Back online! Auto-synced ${result.synced} offline report(s) to NGOs.`
        );
        setTimeout(() => setJustSyncedMsg(null), 5000);
      }
    });

    const interval = setInterval(refreshCount, 4000);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
      if (cleanupAutoSync) cleanupAutoSync();
      clearInterval(interval);
    };
  }, []);

  const handleManualSync = async () => {
    if (!isOnline || syncing) return;
    setSyncing(true);
    const res = await syncOfflineReports();
    await refreshCount();
    setSyncing(false);

    if (res.synced > 0) {
      setJustSyncedMsg(`Synced ${res.synced} report(s) successfully!`);
      setTimeout(() => setJustSyncedMsg(null), 4000);
    }
  };

  // Hide banner when online, nothing queued, and no recent sync alert
  if (isOnline && pendingCount === 0 && !justSyncedMsg) {
    return null;
  }

  if (justSyncedMsg) {
    return (
      <div className="bg-emerald-600 text-white text-xs font-semibold px-4 py-2 text-center flex items-center justify-center gap-2">
        <CheckCircle2 className="w-4 h-4 shrink-0" />
        <span>{justSyncedMsg}</span>
      </div>
    );
  }

  if (!isOnline) {
    return (
      <div className="bg-amber-500 text-slate-950 text-xs font-bold px-4 py-2 text-center flex items-center justify-center gap-2">
        <WifiOff className="w-4 h-4 shrink-0" />
        <span>
          You are offline. Reports &amp; photos are saved locally
          {pendingCount > 0 ? ` (${pendingCount} waiting to sync)` : ""} and will
          upload automatically when signal returns.
        </span>
      </div>
    );
  }

  return (
    <div className="bg-sky-700 text-white text-xs font-semibold px-4 py-2 flex items-center justify-center gap-3">
      <span>
        {pendingCount} offline report(s) waiting to upload to Supabase.
      </span>
      <button
        type="button"
        onClick={handleManualSync}
        disabled={syncing}
        className="inline-flex items-center gap-1 bg-white text-sky-900 px-2.5 py-1 rounded-lg font-bold hover:bg-sky-50 transition"
      >
        <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
        {syncing ? "Syncing..." : "Sync Now"}
      </button>
    </div>
  );
}
