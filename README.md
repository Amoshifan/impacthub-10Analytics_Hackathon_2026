# ImpactHub — Turning Community Trust into Bankable Green Proof

**10Analytics Civic Innovation Hackathon 2026 • Track 2 (Finance) × SDG 12 (Responsible Consumption & Production)**  
**Team:** Matched Team 284 • **Lead Builder:** Amos Kwaghfan  
**Live Deployment:** [https://vercel.app](https://vercel.app)

---

## Overview

**ImpactHub** is a zero-barrier civic fintech and community intelligence platform built to bridge two connected bottlenecks across emerging markets like Nigeria:

1. **The Environmental & Circular Economy Gap (SDG 12):** Nigeria generates over **87,000+ tons** of solid waste daily, yet **less than 12%** of plastic waste is recycled—leaving markets, drains, and neighborhoods across Kano, Lagos, and FCT clogged with unrecovered materials.
2. **The Green Financial Inclusion Gap (World Bank Global Findex `NGA`):** **54.7%** of Nigerian adults lack formal financial accounts (`account_t_d = 45.3%`), and only **18.2%** save formally (`fin17a`). However, **26.8%** actively save via **informal community clubs** (*Adashe / Esusu / Ajo* — `fin17b`).

Informal waste collectors, micro-recyclers, and local residents drive environmental cleanup every day, yet microfinance institutions and impact investors lack verified ground-truth proof to underwrite them. **ImpactHub digitizes community peer verification to convert verified SDG 12 actions into Green Eco-Credits, micro-grants, and circular-economy funding.**

---

## Core Features

### 1. Zero-Limitation Community Reporting (`/report`)
Designed so no citizen or informal collector is excluded by lack of mobile data, Android devices, or English literacy:
* **Offline-First PWA (`IndexedDB` Sync):** Capture photo proof and lock GPS coordinates with zero internet connectivity; reports automatically sync once signal returns.
* **Multilingual Voice AI:** Record voice notes naturally in **Hausa, Yorùbá, Igbo, Nigerian Pidgin, or English**. Multimodal AI transcribes, detects the language, and translates reports into structured NGO/lender tickets.
* **Feature-Phone SMS Shortcode:** Users on basic button phones can send structured SMS alerts (e.g., `REPORT KANO NASSARAWA Tarin shara da robobi sun toshe hanya...`) to drop verified map pins.

### 2. Neighbor Peer Verification Map (`/map`)
* Interactive **Leaflet** map displaying real-time community reports across Nigerian states and LGAs (including **Nassarawa & Tarauni in Kano**, **Surulere in Lagos**, and **FCT**).
* **3-Neighbor Verification Rule:** Mirroring *Adashe* peer accountability, nearby residents confirm local reports. Reaching **3+ unique neighbor confirmations** upgrades an issue to **Verified Actionable Proof**, preventing false claims and greenwashing.
* **Device Fingerprint Anti-Fraud:** Database constraints prevent duplicate verification votes from the same device.

### 3. World Bank Global Findex × Green Underwriting Dashboard (`/dashboard`)
* Combines live crowdsourced field intelligence with **World Bank Global Findex (`NGA`)** indicators (`account_t_d`, `fiaccount_t_d`, `fin17a / 17a1_d`, and `fin17b`) and UNIDO/World Bank Nigeria waste baselines.
* Interactive **Recharts** visualizations breaking down reports by verification status, LGA hotspot density, and inclusive submission channels (App vs. Voice vs. SMS).
* **One-Click Green Dispatch CSV Export:** Enables microfinance banks, impact funds, and municipal waste agencies (e.g., REMASAB, LAWMA) to export verified LGA feeds for credit scoring and pickup routing.

### 4. Community Action Board & Green Eco-Credits (`/actions`)
* Local youth groups and informal waste collectors join scheduled cleanup and PET plastic recovery drives to earn **Verified Green Eco-Credits** and climb the community leaderboard—building an alternative behavioral credit profile.

### 5. Modular SDG Preset Engine (`src/config/sdg.ts`)
* Built with an environment-driven configuration layer (`NEXT_PUBLIC_ACTIVE_SDG`) allowing institutions to switch seamlessly between **SDG 12 (Waste & Sustainable Finance)** and **SDG 6 (Water & Sanitation)**—or onboard new SDGs and countries—without modifying core application logic.

---

## Tech Stack

* **Frontend & PWA:** Next.js 16 (App Router, Turbopack), React, TypeScript, Tailwind CSS, Lucide Icons
* **Database & Realtime Backend:** Supabase (PostgreSQL, Row-Level Security, Realtime Subscriptions)
* **Multimodal AI & NLP:** Google Gemini API (`@google/genai`) with deterministic offline/keyword fallback
* **Geospatial & Analytics:** Leaflet / React-Leaflet, Recharts, IndexedDB offline queue
* **Hosting:** Vercel Edge Network (HTTPS for PWA & Web Audio API)

---

## Project Structure

```text
src/
├── app/
│   ├── page.tsx                 # Landing page with live Nigeria SDG 12 & Findex baseline
│   ├── report/page.tsx          # Offline Photo, Local Voice AI, and SMS Shortcode hub
│   ├── map/page.tsx             # Interactive neighbor peer-verification map
│   ├── dashboard/page.tsx       # World Bank Global Findex x SDG 12 analytics & CSV export
│   ├── actions/page.tsx         # Community cleanup/recycling drives & Eco-Credit leaderboard
│   ├── assistant/page.tsx       # 5-language SDG & financial inclusion assistant
│   └── api/
│       ├── ai/route.ts          # Multimodal voice transcription, translation & chat endpoint
│       └── sms/route.ts         # Feature-phone SMS parser & geocoding webhook
├── components/
│   ├── ai/ChatBox.tsx           # Multilingual interactive chat interface
│   ├── dashboard/ImpactCharts.tsx # Recharts analytical visualizations
│   └── map/LiveMap.tsx          # Client-side Leaflet map component
├── config/
│   ├── sdg.ts                   # Active SDG switcher & Nigerian LGA coordinates
│   └── presets/
│       ├── sdg12-waste.ts       # Track 2 (Finance) x SDG 12 configuration
│       └── sdg6-water.ts        # SDG 6 Water & Sanitation preset
└── data/
    ├── sdg12-stats.json         # World Bank Global Findex (NGA) + Nigeria waste metrics
    └── sdg6-stats.json          # Nigeria WASH baseline dataset
```

---

## Local Setup & Installation

### 1. Clone the Repository
```bash
git clone https://github.com
cd impacthub
```

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment Variables
Create a `.env.local` file in the root directory and add:
```env
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
GEMINI_API_KEY=your_google_gemini_api_key
NEXT_PUBLIC_ACTIVE_SDG=SDG-12
```

### 4. Run Locally
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## License

Built for the **10Analytics Civic Innovation Hackathon 2026** by **Matched Team 284 (Amos Kwaghfan)**.
