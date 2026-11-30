"use client";

import React, { useEffect, useState, useMemo } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import {
  Filter,
  PlusCircle,
  CheckCircle2,
  Clock,
  RefreshCw,
  Map as MapIcon,
} from "lucide-react";
import { supabase, CommunityReport } from "@/lib/supabase";
import { ACTIVE_SDG_CONFIG, NIGERIA_LOCATIONS } from "@/config/sdg";
import ReportCard from "@/components/map/ReportCard";

// Dynamically load Leaflet map client-side only to avoid "window is not defined" during build
const SDGMap = dynamic(() => import("@/components/map/SDGMap"), {
  ssr: false,
  loading: () => (
    <div className="w-full h-full min-h-105 bg-slate-100 rounded-2xl flex items-center justify-center text-sm text-slate-500">
      Loading interactive community map...
    </div>
  ),
});

export default function VerificationMapPage() {
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedReport, setSelectedReport] = useState<CommunityReport | null>(null);

  // Filters
  const [stateFilter, setStateFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [channelFilter, setChannelFilter] = useState<string>("All");

  // Track which reports this browser has already verified
  const [verifiedIds, setVerifiedIds] = useState<string[]>([]);

  useEffect(() => {
    const saved = localStorage.getItem("impacthub_verified_reports");
    if (saved) setVerifiedIds(JSON.parse(saved));
    fetchReports();
  }, []);

  const fetchReports = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("reports")
      .select("*")
      .eq("sdg_code", ACTIVE_SDG_CONFIG.code)
      .order("created_at", { ascending: false });

    if (!error && data) {
      setReports(data as CommunityReport[]);
    }
    setLoading(false);
  };

  // Generate or retrieve lightweight device fingerprint to prevent duplicate verification spam
  const getDeviceFingerprint = () => {
    let fp = localStorage.getItem("impacthub_device_fp");
    if (!fp) {
      fp = `dev_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`;
      localStorage.setItem("impacthub_device_fp", fp);
    }
    return fp;
  };

  // Peer Verification Handler ("Verify issues with neighbors")
  const handleVerifyReport = async (reportId: string): Promise<boolean> => {
    const fingerprint = getDeviceFingerprint();

    const { error } = await supabase.rpc("verify_community_report", {
      p_report_id: reportId,
      p_fingerprint: fingerprint,
    });

    if (error) {
      console.error("Verification error:", error.message);
      return false;
    }

    // Optimistically update UI count & promote to 'verified' at 3 confirmations
    setReports((prev) =>
      prev.map((r) => {
        if (r.id !== reportId) return r;
        const newCount = r.verification_count + 1;
        return {
          ...r,
          verification_count: newCount,
          status: newCount >= 3 && r.status === "pending" ? "verified" : r.status,
        };
      })
    );

    const updated = [...verifiedIds, reportId];
    setVerifiedIds(updated);
    localStorage.setItem("impacthub_verified_reports", JSON.stringify(updated));
    return true;
  };

  const filteredReports = useMemo(() => {
    return reports.filter((r) => {
      if (stateFilter !== "All" && r.state !== stateFilter) return false;
      if (statusFilter !== "All" && r.status !== statusFilter) return false;
      if (channelFilter !== "All" && r.submission_channel !== channelFilter) return false;
      return true;
    });
  }, [reports, stateFilter, statusFilter, channelFilter]);

  const mapCenter: [number, number] = useMemo(() => {
    if (stateFilter !== "All") {
      const found = NIGERIA_LOCATIONS.find((s) => s.name === stateFilter);
      if (found) return [found.lat, found.lng];
    }
    return [12.0022, 8.5920]; // Default center: Nassarawa, Kano
  }, [stateFilter]);

  const verifiedCount = reports.filter(
    (r) => r.status === "verified" || r.status === "in_progress"
  ).length;
  const pendingCount = reports.filter((r) => r.status === "pending").length;

  return (
    <div className="max-w-7xl mx-auto px-4 py-6 space-y-5">
      {/* Top Header & Live Stats */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 px-2.5 py-0.5 rounded-full">
              {ACTIVE_SDG_CONFIG.code} Live Map
            </span>
            <span className="text-xs text-slate-500">
              3 neighbor confirmations = Verified NGO Proof
            </span>
          </div>
          <h1 className="text-2xl font-bold text-slate-900 mt-1 flex items-center gap-2">
            <MapIcon className="w-6 h-6 text-sky-600" />
            Community Gap & Verification Map
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="flex items-center gap-1.5 bg-emerald-50 border border-emerald-200 text-emerald-800 px-3 py-1.5 rounded-xl text-xs font-bold">
            <CheckCircle2 className="w-4 h-4" />
            {verifiedCount} Verified
          </div>
          <div className="flex items-center gap-1.5 bg-rose-50 border border-rose-200 text-rose-800 px-3 py-1.5 rounded-xl text-xs font-bold">
            <Clock className="w-4 h-4" />
            {pendingCount} Pending
          </div>
          <button
            onClick={fetchReports}
            className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600"
            title="Refresh reports"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>
          <Link
            href="/report"
            className="inline-flex items-center gap-1.5 bg-sky-600 hover:bg-sky-700 text-white px-4 py-2 rounded-xl text-xs font-bold shadow-sm transition"
          >
            <PlusCircle className="w-4 h-4" />
            Report Gap
          </Link>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-2xl p-3.5 flex flex-wrap items-center gap-3 shadow-sm">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-600 mr-1">
          <Filter className="w-4 h-4 text-sky-600" />
          Filter:
        </div>

        <select
          value={stateFilter}
          onChange={(e) => {
            setStateFilter(e.target.value);
            setSelectedReport(null);
          }}
          className="text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 bg-slate-50"
        >
          <option value="All">All States (Nigeria)</option>
          {NIGERIA_LOCATIONS.map((s) => (
            <option key={s.name} value={s.name}>
              {s.name} State
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 bg-slate-50"
        >
          <option value="All">All Statuses</option>
          <option value="pending">Needs Verification</option>
          <option value="verified">Community Verified</option>
          <option value="in_progress">NGO Mobilized</option>
          <option value="resolved">Resolved</option>
        </select>

        <select
          value={channelFilter}
          onChange={(e) => setChannelFilter(e.target.value)}
          className="text-xs font-semibold border border-slate-200 rounded-xl px-3 py-2 bg-slate-50"
        >
          <option value="All">All Channels (Photo, Voice, SMS)</option>
          <option value="web_offline">App / Photo</option>
          <option value="voice_local">Local Voice Note</option>
          <option value="sms_feature_phone">Feature-Phone SMS</option>
        </select>
      </div>

      {/* Split Layout: Interactive Map + Scrollable Neighbor Verification Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7 h-112.5 lg:h-162.5 sticky top-4">
          <SDGMap
            reports={filteredReports}
            selectedReport={selectedReport}
            onSelectReport={(r) => setSelectedReport(r)}
            center={mapCenter}
          />
        </div>

        <div className="lg:col-span-5 space-y-4 max-h-162.5 overflow-y-auto pr-1">
          {loading ? (
            <div className="text-center py-12 text-sm text-slate-500">
              Loading community reports...
            </div>
          ) : filteredReports.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-2">
              <p className="font-bold text-slate-800">No reports match these filters</p>
              <p className="text-xs text-slate-500">
                Try switching State to &ldquo;All States&rdquo; or submit a new report via Photo, Voice, or SMS.
              </p>
            </div>
          ) : (
            filteredReports.map((report) => (
              <ReportCard
                key={report.id}
                report={report}
                isSelected={selectedReport?.id === report.id}
                onSelect={(r) => setSelectedReport(r)}
                onVerify={handleVerifyReport}
                hasVerifiedLocally={verifiedIds.includes(report.id)}
              />
            ))
          )}
        </div>
      </div>
    </div>
  );
}
