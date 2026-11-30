"use client";

import React, { useEffect, useState, useMemo } from "react";
import {
  HandHeart,
  Calendar,
  MapPin,
  Users,
  Award,
  CheckCircle2,
  Plus,
  Building2,
  Loader2,
} from "lucide-react";
import { supabase, CommunityAction } from "@/lib/supabase";
import { ACTIVE_SDG_CONFIG, NIGERIA_LOCATIONS } from "@/config/sdg";
import LeaderboardTable from "@/components/actions/LeaderboardTable";

export default function CommunityActionsPage() {
  const [actions, setActions] = useState<CommunityAction[]>([]);
  const [loading, setLoading] = useState(true);
  const [stateFilter, setStateFilter] = useState("All");

  // Local user gamification state (persisted in localStorage for instant demo feedback)
  const [joinedIds, setJoinedIds] = useState<string[]>([]);
  const [userPoints, setUserPoints] = useState<number>(150);
  const [joiningId, setJoiningId] = useState<string | null>(null);

  // Modal state for NGOs / Organizers creating a new action drive
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newOrganizer, setNewOrganizer] = useState("");
  const [newState, setNewState] = useState("Kano");
  const [newLga, setNewLga] = useState("Nassarawa");
  const [newDate, setNewDate] = useState("");
  const [newPoints, setNewPoints] = useState(100);

  useEffect(() => {
    const savedJoined = localStorage.getItem("impacthub_joined_actions");
    const savedPoints = localStorage.getItem("impacthub_user_points");
    if (savedJoined) setJoinedIds(JSON.parse(savedJoined));
    if (savedPoints) setUserPoints(Number(savedPoints));

    fetchActions();
  }, []);

  const fetchActions = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("community_actions")
      .select("*")
      .order("action_date", { ascending: true });

    if (!error && data) {
      setActions(data as CommunityAction[]);
    }
    setLoading(false);
  };

  // Join an action drive & earn impact points
  const handleJoinAction = async (action: CommunityAction) => {
    if (joinedIds.includes(action.id) || joiningId) return;
    setJoiningId(action.id);

    const updatedCount = action.participants_count + 1;

    const { error } = await supabase
      .from("community_actions")
      .update({ participants_count: updatedCount })
      .eq("id", action.id);

    if (!error) {
      setActions((prev) =>
        prev.map((a) =>
          a.id === action.id ? { ...a, participants_count: updatedCount } : a
        )
      );

      const nextJoined = [...joinedIds, action.id];
      const nextPoints = userPoints + action.points_reward;

      setJoinedIds(nextJoined);
      setUserPoints(nextPoints);
      localStorage.setItem("impacthub_joined_actions", JSON.stringify(nextJoined));
      localStorage.setItem("impacthub_user_points", String(nextPoints));
    }

    setJoiningId(null);
  };

  // Create a new NGO / Community Repair Drive
  const handleCreateAction = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newOrganizer.trim()) return;

    setCreating(true);
    const targetDate = newDate
      ? new Date(newDate).toISOString()
      : new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString();

    const { data, error } = await supabase
      .from("community_actions")
      .insert({
        title: newTitle,
        organizer: newOrganizer,
        state: newState,
        lga: newLga,
        action_date: targetDate,
        points_reward: Number(newPoints) || 75,
        participants_count: 1,
      })
      .select()
      .single();

    if (!error && data) {
      setActions((prev) => [data as CommunityAction, ...prev]);
      setNewTitle("");
      setNewOrganizer("");
      setShowCreateForm(false);
    }
    setCreating(false);
  };

  const filteredActions = useMemo(() => {
    if (stateFilter === "All") return actions;
    return actions.filter((a) => a.state === stateFilter);
  }, [actions, stateFilter]);

  const selectedStateObj =
    NIGERIA_LOCATIONS.find((s) => s.name === newState) || NIGERIA_LOCATIONS[0];

  return (
    <div className="max-w-7xl mx-auto px-4 py-8 space-y-6">
      {/* Header & User Impact Wallet */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-emerald-700 bg-emerald-100 px-2.5 py-1 rounded-full">
            {ACTIVE_SDG_CONFIG.code} • Mobilize Local Action
          </span>
          <h1 className="text-2xl font-bold text-slate-900 mt-2 flex items-center gap-2">
            <HandHeart className="w-6 h-6 text-emerald-600" />
            Community Action &amp; NGO Mobilization Board
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Join verified borehole repairs and sanitation drives with local NGOs to earn civic impact points.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2 bg-amber-50 border border-amber-200 px-4 py-2 rounded-xl">
            <Award className="w-5 h-5 text-amber-600" />
            <div>
              <p className="text-[10px] font-bold uppercase text-amber-800">
                Your Civic Points
              </p>
              <p className="text-sm font-extrabold text-slate-900">
                {userPoints} pts
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setShowCreateForm((prev) => !prev)}
            className="inline-flex items-center gap-1.5 bg-slate-900 hover:bg-slate-800 text-white px-4 py-2.5 rounded-xl text-xs font-bold shadow-sm transition"
          >
            <Plus className="w-4 h-4" />
            {showCreateForm ? "Close Form" : "Post NGO Action"}
          </button>
        </div>
      </div>

      {/* Collapsible NGO / Community Action Creator */}
      {showCreateForm && (
        <form
          onSubmit={handleCreateAction}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
        >
          <h2 className="font-bold text-slate-900 text-base">
            Mobilize a New Repair or Sanitation Drive
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Action Drive Title *
              </label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g., Nassarawa Solar Borehole Pump Replacement"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Organizing NGO / Community Group *
              </label>
              <input
                type="text"
                required
                value={newOrganizer}
                onChange={(e) => setNewOrganizer(e.target.value)}
                placeholder="e.g., Kano Youth WASH Coalition"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                State
              </label>
              <select
                value={newState}
                onChange={(e) => {
                  const st = e.target.value;
                  setNewState(st);
                  const found = NIGERIA_LOCATIONS.find((s) => s.name === st);
                  if (found && found.lgas.length > 0) setNewLga(found.lgas[0].name);
                }}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {NIGERIA_LOCATIONS.map((s) => (
                  <option key={s.name} value={s.name}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                LGA
              </label>
              <select
                value={newLga}
                onChange={(e) => setNewLga(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm bg-white"
              >
                {selectedStateObj.lgas.map((l) => (
                  <option key={l.name} value={l.name}>
                    {l.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Action Date
              </label>
              <input
                type="date"
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Volunteer Points
              </label>
              <input
                type="number"
                min={10}
                max={500}
                value={newPoints}
                onChange={(e) => setNewPoints(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 transition"
            >
              {creating && <Loader2 className="w-4 h-4 animate-spin" />}
              Publish Action Drive
            </button>
          </div>
        </form>
      )}

      {/* Main Grid: Upcoming Action Drives (Left) + Community Leaderboard (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-bold text-slate-900 text-base">
              Active Repair &amp; Mobilization Drives ({filteredActions.length})
            </h2>

            <select
              value={stateFilter}
              onChange={(e) => setStateFilter(e.target.value)}
              className="text-xs font-semibold border border-slate-300 rounded-xl px-3 py-1.5 bg-white"
            >
              <option value="All">All States</option>
              {NIGERIA_LOCATIONS.map((s) => (
                <option key={s.name} value={s.name}>
                  {s.name} State
                </option>
              ))}
            </select>
          </div>

          {loading ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              Loading community action drives...
            </div>
          ) : filteredActions.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-sm text-slate-500">
              No scheduled actions in this state yet. Click &ldquo;Post NGO Action&rdquo; above to launch one!
            </div>
          ) : (
            filteredActions.map((action) => {
              const hasJoined = joinedIds.includes(action.id);
              const formattedDate = new Date(action.action_date).toLocaleDateString(
                "en-NG",
                {
                  weekday: "short",
                  month: "short",
                  day: "numeric",
                }
              );

              return (
                <div
                  key={action.id}
                  className="bg-white border border-slate-200 rounded-2xl p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                        +{action.points_reward} pts
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs text-slate-600 font-medium">
                        <Building2 className="w-3.5 h-3.5 text-slate-400" />
                        {action.organizer}
                      </span>
                    </div>

                    <h3 className="font-bold text-slate-900 text-base">
                      {action.title}
                    </h3>

                    <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500">
                      <span className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-sky-600" />
                        {action.lga}, {action.state}
                      </span>
                      <span className="flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        {formattedDate}
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-slate-700">
                        <Users className="w-3.5 h-3.5 text-emerald-600" />
                        {action.participants_count} volunteers joined
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={hasJoined || joiningId === action.id}
                    onClick={() => handleJoinAction(action)}
                    className={`shrink-0 px-4 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition ${
                      hasJoined
                        ? "bg-emerald-100 text-emerald-800 cursor-default"
                        : "bg-emerald-600 hover:bg-emerald-700 text-white shadow-sm"
                    }`}
                  >
                    {hasJoined ? (
                      <>
                        <CheckCircle2 className="w-4 h-4" />
                        Joined Drive
                      </>
                    ) : joiningId === action.id ? (
                      "Joining..."
                    ) : (
                      "Join & Earn Points"
                    )}
                  </button>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Civic Champions Leaderboard */}
        <div className="lg:col-span-5">
          <LeaderboardTable
            currentUserPoints={userPoints}
            joinedCount={joinedIds.length}
          />
        </div>
      </div>
    </div>
  );
}
