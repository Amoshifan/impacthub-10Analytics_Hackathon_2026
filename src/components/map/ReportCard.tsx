"use client";

import React, { useState } from "react";
import {
  Camera,
  Mic,
  MessageSquare,
  CheckCircle2,
  Clock,
  ThumbsUp,
  MapPin,
  Languages,
  Wrench,
} from "lucide-react";
import { CommunityReport } from "@/lib/supabase";

interface ReportCardProps {
  report: CommunityReport;
  isSelected?: boolean;
  onSelect: (report: CommunityReport) => void;
  onVerify: (reportId: string) => Promise<boolean>;
  hasVerifiedLocally: boolean;
}

export default function ReportCard({
  report,
  isSelected,
  onSelect,
  onVerify,
  hasVerifiedLocally,
}: ReportCardProps) {
  const [verifying, setVerifying] = useState(false);

  const handleVerifyClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (hasVerifiedLocally || verifying) return;
    setVerifying(true);
    await onVerify(report.id);
    setVerifying(false);
  };

  // Channel Badge styling (Photo vs Local Voice vs Feature-Phone SMS)
  const channelBadge = {
    web_offline: {
      label: "App / Photo",
      icon: Camera,
      classes: "bg-sky-50 text-sky-700 border-sky-200",
    },
    voice_local: {
      label: `Voice (${report.detected_language || "Local"})`,
      icon: Mic,
      classes: "bg-purple-50 text-purple-700 border-purple-200",
    },
    sms_feature_phone: {
      label: `SMS (${report.detected_language || "Text"})`,
      icon: MessageSquare,
      classes: "bg-amber-50 text-amber-800 border-amber-200",
    },
  }[report.submission_channel] || {
    label: "App Report",
    icon: Camera,
    classes: "bg-slate-100 text-slate-700 border-slate-200",
  };

  const ChannelIcon = channelBadge.icon;

  // Verification Status Badge
  const statusConfig = {
    pending: {
      label: "Needs Neighbor Verification",
      icon: Clock,
      classes: "bg-rose-50 text-rose-700 border-rose-200",
    },
    verified: {
      label: "Community Verified",
      icon: CheckCircle2,
      classes: "bg-emerald-50 text-emerald-700 border-emerald-200",
    },
    in_progress: {
      label: "NGO Mobilized",
      icon: Wrench,
      classes: "bg-blue-50 text-blue-700 border-blue-200",
    },
    resolved: {
      label: "Resolved",
      icon: CheckCircle2,
      classes: "bg-slate-100 text-slate-700 border-slate-200",
    },
  }[report.status];

  const StatusIcon = statusConfig.icon;

  return (
    <div
      onClick={() => onSelect(report)}
      className={`rounded-2xl border p-4 transition cursor-pointer bg-white space-y-3 ${
        isSelected
          ? "border-sky-500 ring-2 ring-sky-200 shadow-md"
          : "border-slate-200 hover:border-slate-300 shadow-sm"
      }`}
    >
      {/* Top Row: Channel Badge + Verification Status */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span
          className={`inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${channelBadge.classes}`}
        >
          <ChannelIcon className="w-3 h-3" />
          {channelBadge.label}
        </span>

        <span
          className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2.5 py-1 rounded-full border ${statusConfig.classes}`}
        >
          <StatusIcon className="w-3 h-3" />
          {statusConfig.label}
        </span>
      </div>

      {/* Title & Location */}
      <div>
        <h3 className="font-bold text-slate-900 text-base leading-snug">
          {report.title}
        </h3>
        <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
          <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
          <span>
            {report.lga}, {report.state} • {report.category}
          </span>
        </div>
      </div>

      {/* Photo Proof (if uploaded) */}
      {report.image_url && (
        <div className="overflow-hidden rounded-xl border border-slate-100">
          <img
            src={report.image_url}
            alt={report.title}
            className="w-full h-40 object-cover"
          />
        </div>
      )}

      {/* English Translation / Description */}
      {report.description && (
        <p className="text-sm text-slate-700 leading-relaxed">
          {report.description}
        </p>
      )}

      {/* Original Local Language Transcript (for Voice & SMS reports) */}
      {report.original_transcript && (
        <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs space-y-1">
          <div className="flex items-center gap-1.5 font-semibold text-slate-700">
            <Languages className="w-3.5 h-3.5 text-sky-600" />
            <span>Original {report.detected_language || "Local"} Report:</span>
          </div>
          <p className="text-slate-600 italic">&ldquo;{report.original_transcript}&rdquo;</p>
        </div>
      )}

      {/* Footer: Reporter Info + Neighbor Verify Button */}
      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        <div className="text-xs text-slate-500">
          By <span className="font-semibold text-slate-700">{report.reporter_alias}</span>
          <span className="mx-1.5">•</span>
          <span className="font-semibold text-slate-800">
            {report.verification_count}/3
          </span>{" "}
          confirmations
        </div>

        <button
          type="button"
          disabled={hasVerifiedLocally || verifying}
          onClick={handleVerifyClick}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition ${
            hasVerifiedLocally
              ? "bg-emerald-100 text-emerald-800 cursor-default"
              : "bg-sky-600 hover:bg-sky-700 text-white shadow-sm"
          }`}
        >
          <ThumbsUp className="w-3.5 h-3.5" />
          {hasVerifiedLocally ? "Verified by You" : verifying ? "Confirming..." : "Verify Issue"}
        </button>
      </div>
    </div>
  );
}
