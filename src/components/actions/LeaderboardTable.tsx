"use client";

import React, { useMemo } from "react";
import { Trophy, Award, CheckCircle2 } from "lucide-react";

export interface ContributorStat {
  alias: string;
  state: string;
  verifiedReports: number;
  actionsJoined: number;
  points: number;
  isCurrentUser?: boolean;
}

interface LeaderboardTableProps {
  contributors?: ContributorStat[];
  currentUserPoints?: number;
  joinedCount?: number;
}

const DEFAULT_CHAMPIONS: ContributorStat[] = [
  {
    alias: "Aisha M. (Nassarawa WASH)",
    state: "Kano",
    verifiedReports: 9,
    actionsJoined: 4,
    points: 420,
  },
  {
    alias: "Kano Youth WASH Network",
    state: "Kano",
    verifiedReports: 7,
    actionsJoined: 3,
    points: 310,
  },
  {
    alias: "Chidinma O.",
    state: "Lagos",
    verifiedReports: 5,
    actionsJoined: 3,
    points: 245,
  },
  {
    alias: "Ibrahim K. (Tarauni)",
    state: "Kano",
    verifiedReports: 4,
    actionsJoined: 2,
    points: 190,
  },
  {
    alias: "Bwari Clean Water Group",
    state: "FCT",
    verifiedReports: 3,
    actionsJoined: 2,
    points: 165,
  },
];

export default function LeaderboardTable({
  contributors = DEFAULT_CHAMPIONS,
  currentUserPoints = 150,
  joinedCount = 1,
}: LeaderboardTableProps) {
  const rankedList = useMemo(() => {
    const currentUserEntry: ContributorStat = {
      alias: "You (Community Volunteer)",
      state: "Kano",
      verifiedReports: 2,
      actionsJoined: joinedCount,
      points: currentUserPoints,
      isCurrentUser: true,
    };

    return [...contributors, currentUserEntry].sort((a, b) => b.points - a.points);
  }, [contributors, currentUserPoints, joinedCount]);

  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm overflow-x-auto">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" />
            Top Community Champions
          </h3>
          <p className="text-xs text-slate-500">
            Citizens &amp; youth groups turning verified proof into local repairs
          </p>
        </div>
      </div>

      <table className="w-full text-left border-collapse text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs text-slate-500 uppercase">
            <th className="py-2.5 px-3">Rank</th>
            <th className="py-2.5 px-3">Citizen / Group</th>
            <th className="py-2.5 px-3">State</th>
            <th className="py-2.5 px-3">Verified Proof</th>
            <th className="py-2.5 px-3 text-right">Impact Points</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
          {rankedList.map((person, index) => (
            <tr
              key={person.alias}
              className={
                person.isCurrentUser
                  ? "bg-sky-50/80 font-semibold"
                  : "hover:bg-slate-50"
              }
            >
              <td className="py-3 px-3 font-extrabold text-slate-700">
                #{index + 1}
              </td>
              <td className="py-3 px-3 font-bold text-slate-900 flex items-center gap-1.5">
                {index === 0 && (
                  <Award className="w-4 h-4 text-amber-500 shrink-0" />
                )}
                <span>{person.alias}</span>
              </td>
              <td className="py-3 px-3 text-slate-600">{person.state}</td>
              <td className="py-3 px-3">
                <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  {person.verifiedReports} reports
                </span>
              </td>
              <td className="py-3 px-3 text-right font-extrabold text-sky-700">
                {person.points} pts
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
