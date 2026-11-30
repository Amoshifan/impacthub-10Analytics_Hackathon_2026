"use client";

import React from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
  CartesianGrid,
} from "recharts";
import { CommunityReport } from "@/lib/supabase";

interface ImpactChartsProps {
  reports: CommunityReport[];
}

const CHANNEL_COLORS = {
  "App / Photo": "#0284c7",    // Sky blue
  "Local Voice": "#9333ea",    // Purple
  "Feature SMS": "#d97706",    // Amber
};

export default function ImpactCharts({ reports }: ImpactChartsProps) {
  // 1. Group Reports by State (Pending vs Verified/Mobilized)
  const stateMap = new Map<
    string,
    { state: string; Verified: number; Pending: number }
  >();

  reports.forEach((r) => {
    const entry = stateMap.get(r.state) || {
      state: r.state,
      Verified: 0,
      Pending: 0,
    };
    if (r.status === "verified" || r.status === "in_progress" || r.status === "resolved") {
      entry.Verified += 1;
    } else {
      entry.Pending += 1;
    }
    stateMap.set(r.state, entry);
  });

  const stateData = Array.from(stateMap.values());

  // 2. Group Reports by Inclusive Reporting Channel
  const channelCounts = [
    {
      name: "App / Photo",
      value: reports.filter((r) => r.submission_channel === "web_offline").length,
    },
    {
      name: "Local Voice",
      value: reports.filter((r) => r.submission_channel === "voice_local").length,
    },
    {
      name: "Feature SMS",
      value: reports.filter((r) => r.submission_channel === "sms_feature_phone").length,
    },
  ].filter((c) => c.value > 0);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Chart 1: Verified vs Pending Proof by State */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="font-bold text-slate-900 text-base">
            Community Reports by State
          </h3>
          <p className="text-xs text-slate-500">
            Comparing neighbor-verified proof ready for NGO dispatch vs. pending reports
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={stateData}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
              <XAxis dataKey="state" tick={{ fontSize: 12 }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
              <Bar dataKey="Verified" fill="#059669" radius={[6, 6, 0, 0]} />
              <Bar dataKey="Pending" fill="#f43f5e" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Chart 2: Zero-Barrier Channel Breakdown */}
      <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm">
        <div className="mb-4">
          <h3 className="font-bold text-slate-900 text-base">
            Inclusive Reporting Channels
          </h3>
          <p className="text-xs text-slate-500">
            Proof submitted via Offline App, Local Language Voice, and Basic SMS
          </p>
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={channelCounts}
                dataKey="value"
                nameKey="name"
                cx="50%"
                cy="50%"
                outerRadius={85}
                label={({ name, percent }) =>
                  `${name} (${Math.round((percent || 0) * 100)}%)`
                }
              >
                {channelCounts.map((entry) => (
                  <Cell
                    key={entry.name}
                    fill={
                      CHANNEL_COLORS[entry.name as keyof typeof CHANNEL_COLORS] ||
                      "#64748b"
                    }
                  />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ fontSize: "12px" }} />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
