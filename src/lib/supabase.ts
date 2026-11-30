import { createClient } from "@supabase/supabase-js";

const rawUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
const supabaseUrl = rawUrl.startsWith("http")
  ? rawUrl
  : "https://supabase.co";
const supabaseAnonKey =
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "placeholder-anon-key";

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type ReportChannel = "web_offline" | "voice_local" | "sms_feature_phone";
export type ReportStatus = "pending" | "verified" | "in_progress" | "resolved";

export interface CommunityReport {
  id: string;
  sdg_code: string;
  title: string;
  description: string | null;
  original_transcript?: string | null; // e.g., Hausa/Yoruba/Igbo voice or SMS text
  detected_language?: string | null;   // e.g., 'Hausa', 'Pidgin', 'English'
  submission_channel: ReportChannel;
  category: string;
  state: string;
  lga: string;
  latitude: number;
  longitude: number;
  image_url: string | null;
  status: ReportStatus;
  verification_count: number;
  reporter_alias: string;
  created_at: string;
}

export interface CommunityAction {
  id: string;
  report_id: string | null;
  title: string;
  organizer: string;
  state: string;
  lga: string;
  action_date: string;
  points_reward: number;
  participants_count: number;
  created_at: string;
}
