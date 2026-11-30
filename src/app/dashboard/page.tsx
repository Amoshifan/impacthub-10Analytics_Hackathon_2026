"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  BarChart3,
  Download,
  CheckCircle2,
  AlertTriangle,
  Mic,
  MessageSquare,
  Database,
} from "lucide-react";
import { supabase, CommunityReport } from "@/lib/supabase";
import {
  ACTIVE_SDG_CONFIG,
  ACTIVE_SDG_STATS,
  NIGERIA_LOCATIONS,
} from "@/config/sdg";
import ImpactCharts from "@/components/dashboard/ImpactCharts";

export default function NGODashboardPage() {
  const [reports, setReports] = useState<CommunityReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedState, setSelectedState] = useState("All");

  useEffect(() => {
    const loadReports = async () => {
      setLoading(true);
      const { data } = await supabase
        .from("reports")
        .select("*")
        .eq("sdg_code", ACTIVE_SDG_CONFIG.code)
        .order("created_at", { ascending: false });

      if (data) setReports(data as CommunityReport[]);
      setLoading(false);
    };
    loadReports();
  }, []);

  const filteredReports = useMemo(() => {
    if (selectedState === "All") return reports;
    return reports.filter((r) => r.state === selectedState);
  }, [reports, selectedState]);

  const verifiedReports = filteredReports.filter(
    (r) => r.status === "verified" || r.status === "in_progress"
  );
  const nonSmartphoneReports = filteredReports.filter(
    (r) =>
      r.submission_channel === "voice_local" ||
      r.submission_channel === "sms_feature_phone"
  );

  const handleExportCSV = () => {
    const headers = [
      "ID",
      "SDG",
      "State",
      "LGA",
      "Category",
      "Title",
      "Status",
      "Verifications",
      "Channel",
      "Language",
      "Latitude",
      "Longitude",
      "Created_At",
    ];

    const rows = filteredReports.map((r) => [
      r.id,
      r.sdg_code,
      r.state,
      r.lga,
      `"${r.category}"`,
      `"${r.title.replace(/"/g, '""')}"`,
      r.status,
      r.verification_count,
      r.submission_channel,
      r.detected_language || "English",
      r.latitude,
      r.longitude,
      r.created_at,
    ]);

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `impacthub_${ACTIVE_SDG_CONFIG.code.toLowerCase()}_${selectedState.toLowerCase()}_proof.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const isSDG12 = ACTIVE_SDG_CONFIG.code === "SDG-12";
  const statsRecord = ACTIVE_SDG_STATS as Record<string, any>;

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 px-2.5 py-1 rounded-full">
            {ACTIVE_SDG_CONFIG.code} • NGO &amp; Green Finance Intelligence
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-2 flex items-center gap-2">
            <BarChart3 className="w-6 h-6 text-sky-600" />
            Verified Community Data &amp; Analytics
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <select
            value={selectedState}
            onChange={(e) => setSelectedState(e.target.value)}
            className="text-xs font-semibold border border-slate-300 rounded-xl px-3.5 py-2.5 bg-white"
          >
            <option value="All">All States (Nigeria)</option>
            {NIGERIA_LOCATIONS.map((s) => (
              <option key={s.name} value={s.name}>
                {s.name} State
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={handleExportCSV}
            className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            Export Green Dispatch CSV
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-slate-500 text-xs font-semibold">
            <span>Total Community Gaps</span>
            <AlertTriangle className="w-4 h-4 text-amber-500" />
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">
            {filteredReports.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">Crowdsourced across LGAs</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-emerald-700 text-xs font-semibold">
            <span>Verified Actionable Proof</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <p className="text-3xl font-extrabold text-emerald-700 mt-2">
            {verifiedReports.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">3+ neighbor confirmations</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-purple-700 text-xs font-semibold">
            <span>Voice &amp; SMS Reports</span>
            <div className="flex gap-1">
              <Mic className="w-4 h-4 text-purple-600" />
              <MessageSquare className="w-4 h-4 text-amber-600" />
            </div>
          </div>
          <p className="text-3xl font-extrabold text-slate-900 mt-2">
            {nonSmartphoneReports.length}
          </p>
          <p className="text-xs text-slate-500 mt-1">
            Zero-barrier local inclusion
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
          <div className="flex items-center justify-between text-sky-700 text-xs font-semibold">
            <span>
              {isSDG12 ? "National Recycling Rate" : "National Water Baseline"}
            </span>
            <Database className="w-4 h-4 text-sky-600" />
          </div>
          <p className="text-3xl font-extrabold text-sky-700 mt-2">
            {ACTIVE_SDG_STATS.national_overview.primary_metric_pct}%
          </p>
          <p className="text-xs text-slate-500 mt-1">
            World Bank Findex × SDG 12
          </p>
        </div>
      </div>

      {/* Interactive Recharts Visualizations */}
      {!loading && <ImpactCharts reports={filteredReports} />}

      {/* World Bank Global Findex × SDG 12 Green Underwriting Panel */}
      {isSDG12 && statsRecord.findex_metadata && (
        <div className="bg-linear-to-r from-slate-900 to-sky-950 text-white rounded-2xl p-6 shadow-sm space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <span className="text-[11px] font-bold uppercase tracking-wider text-amber-300">
                World Bank Global Findex (NGA) × Track 2 Underwriting Signal
              </span>
              <h3 className="text-lg font-bold mt-0.5">
                Turning Informal Community Trust (fin17b) into Formal Green Credit
              </h3>
            </div>
            <span className="text-xs bg-white/10 px-3 py-1 rounded-full text-sky-200">
              {statsRecord.findex_metadata.incomegroupwb24} •{" "}
              {statsRecord.findex_metadata.regionwb24_hi}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
            <div className="bg-white/10 rounded-xl p-3.5">
              <p className="text-sky-200 font-mono">account_t_d</p>
              <p className="text-2xl font-extrabold text-white mt-1">
                {statsRecord.national_overview.findex_account_t_d_pct}%
              </p>
              <p className="text-sky-100/80 mt-1">
                Adults with formal/mobile account (54.7% unbanked gap)
              </p>
            </div>

            <div className="bg-white/10 rounded-xl p-3.5">
              <p className="text-sky-200 font-mono">fiaccount_t_d</p>
              <p className="text-2xl font-extrabold text-white mt-1">
                {statsRecord.national_overview.findex_fiaccount_t_d_pct}%
              </p>
              <p className="text-sky-100/80 mt-1">
                Traditional bank account access
              </p>
            </div>

            <div className="bg-white/10 rounded-xl p-3.5">
              <p className="text-sky-200 font-mono">fin17a / 17a1_d</p>
              <p className="text-2xl font-extrabold text-amber-300 mt-1">
                {statsRecord.national_overview.findex_fin17a_formal_save_pct}%
              </p>
              <p className="text-sky-100/80 mt-1">
                Formal savings rate (capital bottleneck)
              </p>
            </div>

            <div className="bg-emerald-500/20 border border-emerald-400/30 rounded-xl p-3.5">
              <p className="text-emerald-200 font-mono">fin17b (Adashe/Esusu)</p>
              <p className="text-2xl font-extrabold text-emerald-300 mt-1">
                {statsRecord.national_overview.findex_fin17b_informal_club_pct}%
              </p>
              <p className="text-emerald-100/90 mt-1">
                Save via informal neighbor clubs—powered by ImpactHub verification!
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Priority State Baseline Benchmark Table */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm overflow-x-auto">
        <div className="mb-3">
          <h3 className="font-bold text-slate-900 text-base">
            Regional {ACTIVE_SDG_CONFIG.code} Baseline vs. Live Field Reports
          </h3>
          <p className="text-xs text-slate-500">
            Source: {ACTIVE_SDG_STATS.dataset_source}
          </p>
        </div>
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
              <th className="py-2.5 px-3">State</th>
              <th className="py-2.5 px-3">
                {isSDG12 ? "Waste Collection Coverage" : "Basic Water Access"}
              </th>
              <th className="py-2.5 px-3">
                {isSDG12 ? "Plastic Recovery Rate" : "Basic Sanitation"}
              </th>
              <th className="py-2.5 px-3">Primary Infrastructure &amp; Finance Gap</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
            {ACTIVE_SDG_STATS.priority_states.map((row) => (
              <tr key={row.state} className="hover:bg-slate-50">
                <td className="py-3 px-3 font-bold text-slate-900">{row.state}</td>
                <td className="py-3 px-3 text-sky-700 font-semibold">
                  {row.coverage_pct}%
                </td>
                <td className="py-3 px-3 text-amber-700 font-semibold">
                  {row.secondary_pct}%
                </td>
                <td className="py-3 px-3 text-slate-600">{row.top_gap}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
