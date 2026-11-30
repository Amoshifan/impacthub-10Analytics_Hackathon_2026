"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Camera,
  Mic,
  Square,
  MessageSquare,
  WifiOff,
  CheckCircle2,
  MapPin,
  Loader2,
  Send,
  Sparkles,
  Phone,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { queueReportOffline, syncOfflineReports } from "@/lib/offline-queue";
import {
  ACTIVE_SDG_CONFIG,
  NIGERIA_LOCATIONS,
  resolveCoordinates,
} from "@/config/sdg";

type TabType = "photo" | "voice" | "sms";

export default function ReportHubPage() {
  const [activeTab, setActiveTab] = useState<TabType>("photo");
  const [isOnline, setIsOnline] = useState(true);

  // Shared Form State (also auto-populated by Voice AI!)
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState(ACTIVE_SDG_CONFIG.categories[0]);
  const [stateName, setStateName] = useState("Kano");
  const [lgaName, setLgaName] = useState("Nassarawa");
  const [description, setDescription] = useState("");
  const [reporterAlias, setReporterAlias] = useState("");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const [gpsCoords, setGpsCoords] = useState<{ lat: number; lng: number } | null>(null);

  // Voice Metadata (if populated from Tab 2)
  const [originalTranscript, setOriginalTranscript] = useState<string | null>(null);
  const [detectedLanguage, setDetectedLanguage] = useState<string | null>(null);

  // Submission & Feedback State
  const [submitting, setSubmitting] = useState(false);
  const [statusBanner, setStatusBanner] = useState<{
    type: "online" | "offline" | "error";
    text: string;
  } | null>(null);

  // Voice Recorder State
  const [isRecording, setIsRecording] = useState(false);
  const [processingAudio, setProcessingAudio] = useState(false);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  // SMS Simulator State
  const [smsSender, setSmsSender] = useState("+2348031234567");
  const [smsText, setSmsText] = useState(
    "REPORT KANO NASSARAWA Fanfon tuka-tuka a bayan kasuwa ya lalace kwana biyar"
  );
  const [smsSending, setSmsSending] = useState(false);
  const [smsReply, setSmsReply] = useState<string | null>(null);

  useEffect(() => {
    setIsOnline(navigator.onLine);
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  // Update default LGA when State changes
  const selectedStateObj =
    NIGERIA_LOCATIONS.find((s) => s.name === stateName) || NIGERIA_LOCATIONS[0];

  const handleStateChange = (newState: string) => {
    setStateName(newState);
    const found = NIGERIA_LOCATIONS.find((s) => s.name === newState);
    if (found && found.lgas.length > 0) {
      setLgaName(found.lgas[0].name);
    }
  };

  // Grab Device GPS (works offline via device hardware!)
  const handleGetGPS = () => {
    if (!navigator.geolocation) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        setGpsCoords({ lat: pos.coords.latitude, lng: pos.coords.longitude });
      },
      () => {
        // Fallback to LGA centroid if permission denied
        setGpsCoords(resolveCoordinates(stateName, lgaName));
      }
    );
  };

  const handlePhotoSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoFile(file);
    setPhotoPreview(URL.createObjectURL(file));
  };

  // =========================================================================
  // SUBMIT PHOTO / VOICE REPORT (ONLINE DIRECT OR OFFLINE INDEXEDDB QUEUE)
  // =========================================================================
  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;

    setSubmitting(true);
    setStatusBanner(null);

    const coords = gpsCoords || resolveCoordinates(stateName, lgaName);
    const channel = originalTranscript ? "voice_local" : "web_offline";

    try {
      // 1. OFFLINE PATH: Store in IndexedDB safely (including camera photo blob)
      if (!navigator.onLine) {
        await queueReportOffline({
          sdg_code: ACTIVE_SDG_CONFIG.code,
          title,
          description,
          category,
          state: stateName,
          lga: lgaName,
          latitude: coords.lat,
          longitude: coords.lng,
          reporter_alias: reporterAlias || "Community Member",
          photoBlob: photoFile || undefined,
        });

        setStatusBanner({
          type: "offline",
          text: "No internet detected — Saved safely offline! It will auto-sync to NGOs the second your signal returns.",
        });
        resetForm();
        return;
      }

      // 2. ONLINE PATH: Upload photo if attached, then insert into Supabase
      let image_url: string | null = null;
      if (photoFile) {
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 8)}.jpg`;
        const { error: uploadErr } = await supabase.storage
          .from("report-images")
          .upload(fileName, photoFile, { contentType: photoFile.type || "image/jpeg" });

        if (!uploadErr) {
          const { data: pub } = supabase.storage.from("report-images").getPublicUrl(fileName);
          image_url = pub.publicUrl;
        }
      }

      const { error } = await supabase.from("reports").insert({
        sdg_code: ACTIVE_SDG_CONFIG.code,
        title,
        description,
        original_transcript: originalTranscript,
        detected_language: detectedLanguage || "English",
        submission_channel: channel,
        category,
        state: stateName,
        lga: lgaName,
        latitude: coords.lat,
        longitude: coords.lng,
        image_url,
        reporter_alias: reporterAlias || "Community Member",
      });

      if (error) throw error;

      // Flush any earlier offline items too
      await syncOfflineReports();

      setStatusBanner({
        type: "online",
        text: "Report published live! Neighbors can now verify it on the map so NGOs can act.",
      });
      resetForm();
    } catch (err) {
      console.error(err);
      // Graceful fallback to offline queue if network drops mid-submit
      await queueReportOffline({
        sdg_code: ACTIVE_SDG_CONFIG.code,
        title,
        description,
        category,
        state: stateName,
        lga: lgaName,
        latitude: coords.lat,
        longitude: coords.lng,
        reporter_alias: reporterAlias || "Community Member",
        photoBlob: photoFile || undefined,
      });
      setStatusBanner({
        type: "offline",
        text: "Network unstable — Queued offline automatically so your proof isn't lost.",
      });
      resetForm();
    } finally {
      setSubmitting(false);
    }
  };

  const resetForm = () => {
    setTitle("");
    setDescription("");
    setPhotoFile(null);
    setPhotoPreview(null);
    setOriginalTranscript(null);
    setDetectedLanguage(null);
  };

  // =========================================================================
  // TAB 2: MULTILINGUAL VOICE RECORDER (HAUSA, YORUBA, IGBO, PIDGIN, ENGLISH)
  // =========================================================================
  const startRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: "audio/webm" });
        await processVoiceBlob(audioBlob);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
      setStatusBanner(null);
    } catch {
      setStatusBanner({
        type: "error",
        text: "Microphone permission denied or unavailable on this device.",
      });
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
    }
  };

  const processVoiceBlob = async (audioBlob: Blob) => {
    setProcessingAudio(true);
    try {
      const formData = new FormData();
      formData.append("audio", audioBlob, "report.webm");
      formData.append("state", stateName);
      formData.append("lga", lgaName);

      const res = await fetch("/api/voice-report", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to transcribe voice note");

      // Auto-populate the shared report form and switch to review tab
      if (data.title) setTitle(data.title);
      if (data.description) setDescription(data.description);
      if (data.category && ACTIVE_SDG_CONFIG.categories.includes(data.category)) {
        setCategory(data.category);
      }
      if (data.state) handleStateChange(data.state);
      if (data.lga) setLgaName(data.lga);

      setOriginalTranscript(data.transcript || null);
      setDetectedLanguage(data.language || "Local Language");
      setActiveTab("photo");

      setStatusBanner({
        type: "online",
        text: `Voice note translated (${data.language || "Detected"})! Review the details below and click Submit.`,
      });
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Could not process audio.";
      setStatusBanner({
        type: "error",
        text: message,
      });
    } finally {
      setProcessingAudio(false);
    }
  };

  // =========================================================================
  // TAB 3: OFFLINE SMS GATEWAY SIMULATOR (2G / FEATURE PHONE INGESTION)
  // =========================================================================
  const handleSendSms = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!smsText.trim()) return;

    setSmsSending(true);
    setSmsReply(null);

    try {
      const res = await fetch("/api/sms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          from: smsSender,
          text: smsText,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "SMS gateway error");

      setSmsReply(
        data.reply || "SMS Received! Report logged and assigned to local community verifiers."
      );
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : "Failed to send SMS.";
      setSmsReply(`Error: ${message}`);
    } finally {
      setSmsSending(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 py-8">
      {/* Header & Connectivity Status */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Community Report Hub</h1>
          <p className="text-sm text-slate-600">
            Submit infrastructure &amp; {ACTIVE_SDG_CONFIG.shortName
} issues via Photo, Local Voice, or 2G SMS.
          </p>
        </div>

        <div
          className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${
            isOnline
              ? "bg-emerald-50 text-emerald-700 border-emerald-200"
              : "bg-amber-50 text-amber-800 border-amber-200"
          }`}
        >
          {isOnline ? (
            <>
              <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
              Online — Live Sync Active
            </>
          ) : (
            <>
              <WifiOff className="w-3.5 h-3.5" />
              Offline Mode — Local Queue Ready
            </>
          )}
        </div>
      </div>

      {/* Status Banner */}
      {statusBanner && (
        <div
          className={`mb-6 p-4 rounded-xl border flex items-start gap-3 text-sm ${
            statusBanner.type === "online"
              ? "bg-emerald-50 border-emerald-200 text-emerald-900"
              : statusBanner.type === "offline"
              ? "bg-amber-50 border-amber-200 text-amber-900"
              : "bg-red-50 border-red-200 text-red-900"
          }`}
        >
          <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
          <p>{statusBanner.text}</p>
        </div>
      )}

      {/* Channel Switcher Tabs */}
      <div className="grid grid-cols-3 gap-2 p-1 bg-slate-100 rounded-xl mb-6">
        <button
          type="button"
          onClick={() => setActiveTab("photo")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition ${
            activeTab === "photo"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Camera className="w-4 h-4" />
          <span>Photo &amp; Form</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("voice")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition ${
            activeTab === "voice"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <Mic className="w-4 h-4" />
          <span>Local Voice</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab("sms")}
          className={`flex items-center justify-center gap-2 py-2.5 px-3 rounded-lg text-sm font-medium transition ${
            activeTab === "sms"
              ? "bg-white text-slate-900 shadow-sm"
              : "text-slate-600 hover:text-slate-900"
          }`}
        >
          <MessageSquare className="w-4 h-4" />
          <span>2G SMS</span>
        </button>
      </div>

      {/* =================================================================== */}
      {/* TAB 1: PHOTO & STRUCTURED REPORT FORM                               */}
      {/* =================================================================== */}
      {activeTab === "photo" && (
        <form
          onSubmit={handleFormSubmit}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-5"
        >
          {originalTranscript && (
            <div className="p-3 bg-indigo-50 border border-indigo-200 rounded-xl text-xs text-indigo-900 space-y-1">
              <div className="font-semibold flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                Auto-filled from Voice ({detectedLanguage})
              </div>
              <p className="italic">&ldquo;{originalTranscript}&rdquo;</p>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Issue Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Broken handpump behind Nassarawa market"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {ACTIVE_SDG_CONFIG.categories.map((cat: string) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                State
              </label>
              <select
                value={stateName}
                onChange={(e) => handleStateChange(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {NIGERIA_LOCATIONS.map((st) => (
                  <option key={st.name} value={st.name}>
                    {st.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                LGA
              </label>
              <select
                value={lgaName}
                onChange={(e) => setLgaName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500"
              >
                {selectedStateObj.lgas.map((lga) => (
                  <option key={lga.name} value={lga.name}>
                    {lga.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Details &amp; Impact
            </label>
            <textarea
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe how many households are affected and how long this has lasted..."
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          {/* Photo & GPS Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Photo Evidence (Optional)
              </label>
              <label className="flex items-center justify-center gap-2 border-2 border-dashed border-slate-300 rounded-xl p-3 cursor-pointer hover:border-emerald-500 transition text-sm text-slate-600">
                <Camera className="w-4 h-4 text-slate-500" />
                <span>{photoFile ? photoFile.name : "Capture or Upload Photo"}</span>
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoSelect}
                  className="hidden"
                />
              </label>
              {photoPreview && (
                <img
                  src={photoPreview}
                  alt="Preview"
                  className="mt-2 h-24 w-full object-cover rounded-lg border border-slate-200"
                />
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">
                Location Coordinates
              </label>
              <button
                type="button"
                onClick={handleGetGPS}
                className="w-full flex items-center justify-center gap-2 border border-slate-300 rounded-xl p-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                <MapPin className="w-4 h-4 text-emerald-600" />
                {gpsCoords
                  ? `${gpsCoords.lat.toFixed(4)}, ${gpsCoords.lng.toFixed(4)}`
                  : "Pin Exact Device GPS"}
              </button>
              <p className="text-xs text-slate-500 mt-1">
                Works offline. Defaults to {lgaName} center if skipped.
              </p>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Your Name or Alias (Optional)
            </label>
            <input
              type="text"
              value={reporterAlias}
              onChange={(e) => setReporterAlias(e.target.value)}
              placeholder="Community Member"
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-semibold py-3 px-4 rounded-xl transition"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Saving Report...
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                {isOnline ? "Publish Live Report" : "Save to Offline Queue"}
              </>
            )}
          </button>
        </form>
      )}

      {/* =================================================================== */}
      {/* TAB 2: MULTILINGUAL VOICE RECORDER                                  */}
      {/* =================================================================== */}
      {activeTab === "voice" && (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 shadow-sm text-center space-y-5">
          <div className="max-w-md mx-auto space-y-2">
            <h2 className="text-lg font-semibold text-slate-900">
              Speak in Hausa, Yoruba, Igbo, Pidgin, or English
            </h2>
            <p className="text-sm text-slate-600">
              Record a quick voice note describing the problem and location. Our AI will transcribe,
              translate, and fill out the report form automatically.
            </p>
          </div>

          <div className="py-4 flex justify-center">
            {!isRecording ? (
              <button
                type="button"
                disabled={processingAudio}
                onClick={startRecording}
                className="w-24 h-24 rounded-full bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white flex flex-col items-center justify-center gap-1 shadow-lg transition"
              >
                {processingAudio ? (
                  <Loader2 className="w-8 h-8 animate-spin" />
                ) : (
                  <>
                    <Mic className="w-8 h-8" />
                    <span className="text-xs font-medium">Record</span>
                  </>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={stopRecording}
                className="w-24 h-24 rounded-full bg-red-600 hover:bg-red-700 text-white flex flex-col items-center justify-center gap-1 shadow-lg animate-pulse"
              >
                <Square className="w-7 h-7" />
                <span className="text-xs font-medium">Stop</span>
              </button>
            )}
          </div>

          {processingAudio && (
            <p className="text-sm text-emerald-700 font-medium">
              Transcribing &amp; translating local audio...
            </p>
          )}
        </div>
      )}

      {/* =================================================================== */}
      {/* TAB 3: OFFLINE 2G SMS SIMULATOR                                     */}
      {/* =================================================================== */}
      {activeTab === "sms" && (
        <form
          onSubmit={handleSendSms}
          className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm space-y-4"
        >
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              2G Feature-Phone SMS Gateway
            </h2>
            <p className="text-sm text-slate-600">
              Test how residents without smartphones or mobile data submit reports via basic SMS.
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              Sender Phone Number
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                value={smsSender}
                onChange={(e) => setSmsSender(e.target.value)}
                className="w-full rounded-lg border border-slate-300 pl-9 pr-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">
              SMS Payload (Format: REPORT STATE LGA MESSAGE)
            </label>
            <textarea
              rows={3}
              value={smsText}
              onChange={(e) => setSmsText(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3.5 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={smsSending}
            className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white font-semibold py-2.5 px-4 rounded-xl transition"
          >
            {smsSending ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Sending to SMS Webhook...
              </>
            ) : (
              <>
                <MessageSquare className="w-4 h-4" />
                Simulate Incoming SMS
              </>
            )}
          </button>

          {smsReply && (
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-sm text-slate-800">
              <span className="font-semibold block mb-1">Gateway Auto-Reply:</span>
              {smsReply}
            </div>
          )}
        </form>
      )}
    </div>
  );
}
