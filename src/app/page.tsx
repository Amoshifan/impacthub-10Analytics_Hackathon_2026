import Link from "next/link";
import {
  Recycle,
  Camera,
  Mic,
  MessageSquare,
  MapPin,
  CheckCircle2,
  BarChart3,
  Bot,
  ArrowRight,
  ShieldCheck,
  Leaf,
} from "lucide-react";
import { ACTIVE_SDG_CONFIG, ACTIVE_SDG_STATS } from "@/config/sdg";

export default function ImpactHubHome() {
  const isSDG12 = ACTIVE_SDG_CONFIG.code === "SDG-12";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      {/* Hero Section */}
      <section className="bg-linear-to-br from-sky-900 via-sky-800 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-4 py-16 md:py-24 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 bg-sky-700/60 border border-sky-400/30 px-3.5 py-1.5 rounded-full text-xs font-bold tracking-wide uppercase">
              <Recycle className="w-4 h-4 text-amber-300" />
              {ACTIVE_SDG_CONFIG.code} • 10Analytics Civic Innovation
            </div>

            <h1 className="text-3xl sm:text-5xl font-extrabold leading-tight tracking-tight">
              Turning global goals into{" "}
              <span className="text-sky-300">verified local action.</span>
            </h1>

            <p className="text-base sm:text-lg text-sky-100 max-w-2xl leading-relaxed">
              {ACTIVE_SDG_CONFIG.heroSubtitle}
            </p>

            {/* Primary CTA Buttons */}
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/report"
                className="inline-flex items-center gap-2 bg-sky-500 hover:bg-sky-400 text-slate-950 font-extrabold px-6 py-3.5 rounded-xl text-sm shadow-lg transition"
              >
                Report a Community Gap
                <ArrowRight className="w-4 h-4" />
              </Link>

              <Link
                href="/map"
                className="inline-flex items-center gap-2 bg-white/10 hover:bg-white/20 border border-white/20 text-white font-bold px-6 py-3.5 rounded-xl text-sm transition"
              >
                <MapPin className="w-4 h-4 text-emerald-300" />
                Verify Live Map
              </Link>
            </div>
          </div>

          {/* Right Card: Live Baseline Snapshot */}
          <div className="lg:col-span-5 bg-white/10 backdrop-blur-md border border-white/15 rounded-3xl p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-white/15 pb-3">
              <span className="text-xs font-bold uppercase tracking-wider text-sky-200">
                Why Local Proof Matters
              </span>
              <span className="text-[11px] bg-emerald-500/20 text-emerald-200 px-2.5 py-0.5 rounded-full font-semibold">
                Nigeria {ACTIVE_SDG_CONFIG.code} Baseline
              </span>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="bg-slate-950/40 rounded-2xl p-4">
                <p className="text-2xl sm:text-3xl font-extrabold text-amber-300">
                  {ACTIVE_SDG_STATS.national_overview.gap_rate_pct}%
                </p>
                <p className="text-xs text-sky-100 mt-1">
                  {isSDG12
                    ? "Municipal waste unmanaged due to unmapped dumping hotspots"
                    : "Water points non-functional due to delayed reporting"}
                </p>
              </div>

              <div className="bg-slate-950/40 rounded-2xl p-4">
                <p className="text-2xl sm:text-3xl font-extrabold text-sky-300">
                  {ACTIVE_SDG_STATS.national_overview.primary_metric_pct}%
                </p>
                <p className="text-xs text-sky-100 mt-1">
                  {isSDG12
                    ? "National plastic waste recovery & recycling rate"
                    : "National basic water access rate"}
                </p>
              </div>
            </div>

            <div className="bg-sky-950/60 border border-sky-400/20 rounded-2xl p-4 text-xs text-sky-100 flex items-start gap-3">
              <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              <p>
                <strong>3-Neighbor Verification Rule:</strong> Every report requires peer confirmation from nearby residents before NGOs dispatch cleanup or repair teams.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Zero-Barrier Reporting Channels Section */}
      <section className="max-w-7xl mx-auto px-4 py-14 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <span className="text-xs font-bold uppercase tracking-wider text-sky-700 bg-sky-100 px-3 py-1 rounded-full">
            Zero-Limitation Access
          </span>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
            Three Ways Every Citizen Can Report
          </h2>
          <p className="text-sm text-slate-600">
            Designed so no community is excluded by lack of mobile data, smartphones, or English literacy.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-sky-100 text-sky-700 flex items-center justify-center">
              <Camera className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-slate-900">
              1. Offline Photo &amp; GPS App
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Snap photo proof and lock coordinates with zero internet. Reports save safely in IndexedDB and auto-sync when signal returns.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-purple-100 text-purple-700 flex items-center justify-center">
              <Mic className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-slate-900">
              2. Local Language Voice AI
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              Speak naturally in <strong>Hausa, Yorùbá, Igbo, or Pidgin</strong>. Multimodal AI transcribes and translates your voice into an NGO-ready ticket.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-3">
            <div className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <MessageSquare className="w-6 h-6" />
            </div>
            <h3 className="font-bold text-lg text-slate-900">
              3. Feature-Phone SMS Code
            </h3>
            <p className="text-sm text-slate-600 leading-relaxed">
              No Android phone? Text <code className="bg-slate-100 px-1.5 py-0.5 rounded text-xs font-mono">REPORT KANO NASSARAWA...</code> in any language to drop a live map pin.
            </p>
          </div>
        </div>
      </section>

      {/* Quick Navigation Cards to All Modules */}
      <section className="max-w-7xl mx-auto px-4 pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            href="/map"
            className="group bg-white border border-slate-200 hover:border-sky-400 rounded-2xl p-5 shadow-sm transition space-y-2"
          >
            <CheckCircle2 className="w-6 h-6 text-emerald-600" />
            <h4 className="font-bold text-slate-900 group-hover:text-sky-700">
              Neighbor Verification Map →
            </h4>
            <p className="text-xs text-slate-500">
              Confirm local reports and validate community urgency.
            </p>
          </Link>

          <Link
            href="/dashboard"
            className="group bg-white border border-slate-200 hover:border-sky-400 rounded-2xl p-5 shadow-sm transition space-y-2"
          >
            <BarChart3 className="w-6 h-6 text-sky-600" />
            <h4 className="font-bold text-slate-900 group-hover:text-sky-700">
              NGO Analytics &amp; CSV →
            </h4>
            <p className="text-xs text-slate-500">
              Inspect verified LGA charts and export field dispatch data.
            </p>
          </Link>

          <Link
            href="/actions"
            className="group bg-white border border-slate-200 hover:border-sky-400 rounded-2xl p-5 shadow-sm transition space-y-2"
          >
            <Leaf className="w-6 h-6 text-amber-600" />
            <h4 className="font-bold text-slate-900 group-hover:text-sky-700">
              Community Action Board →
            </h4>
            <p className="text-xs text-slate-500">
              {isSDG12
                ? "Join local cleanup & recycling drives and climb the leaderboard."
                : "Join local borehole repair drives and climb the leaderboard."}
            </p>
          </Link>

          <Link
            href="/assistant"
            className="group bg-white border border-slate-200 hover:border-sky-400 rounded-2xl p-5 shadow-sm transition space-y-2"
          >
            <Bot className="w-6 h-6 text-purple-600" />
            <h4 className="font-bold text-slate-900 group-hover:text-sky-700">
              Multilingual SDG Assistant →
            </h4>
            <p className="text-xs text-slate-500">
              {isSDG12
                ? "Ask waste & recycling questions in 5 Nigerian languages."
                : "Ask water & sanitation questions in 5 Nigerian languages."}
            </p>
          </Link>
        </div>
      </section>
    </div>
  );
}
