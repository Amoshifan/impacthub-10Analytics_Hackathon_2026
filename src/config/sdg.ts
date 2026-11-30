import { SDG6_CONFIG } from "./presets/sdg6-water";
import { SDG12_CONFIG } from "./presets/sdg12-waste";
import sdg6Stats from "@/data/sdg6-stats.json";
import sdg12Stats from "@/data/sdg12-stats.json";

export interface LGAInfo {
  name: string;
  lat: number;
  lng: number;
}

export interface StateInfo {
  name: string;
  lat: number;
  lng: number;
  lgas: LGAInfo[];
}

// Controlled via .env.local -> NEXT_PUBLIC_ACTIVE_SDG=SDG-12 (defaults to SDG-12)
const activeMode = (process.env.NEXT_PUBLIC_ACTIVE_SDG || "SDG-12").toUpperCase();

export const ACTIVE_SDG_CONFIG =
  activeMode === "SDG-6" ? SDG6_CONFIG : SDG12_CONFIG;

export const ACTIVE_SDG_STATS =
  activeMode === "SDG-6" ? sdg6Stats : sdg12Stats;

export const NIGERIA_LOCATIONS: StateInfo[] = [
  {
    name: "Kano",
    lat: 12.0022,
    lng: 8.5920,
    lgas: [
      { name: "Nassarawa", lat: 12.0022, lng: 8.5920 },
      { name: "Tarauni", lat: 11.9765, lng: 8.5583 },
      { name: "Dala", lat: 12.0078, lng: 8.5042 },
      { name: "Gwale", lat: 11.9881, lng: 8.4962 },
      { name: "Fagge", lat: 12.0114, lng: 8.5326 },
      { name: "Kumbotso", lat: 11.8902, lng: 8.5030 },
    ],
  },
  {
    name: "Lagos",
    lat: 6.5244,
    lng: 3.3792,
    lgas: [
      { name: "Ikeja", lat: 6.6018, lng: 3.3515 },
      { name: "Surulere", lat: 6.5059, lng: 3.3509 },
      { name: "Alimosho", lat: 6.6106, lng: 3.2958 },
      { name: "Ikorodu", lat: 6.6194, lng: 3.5105 },
      { name: "Eti-Osa", lat: 6.4584, lng: 3.6015 },
    ],
  },
  {
    name: "FCT",
    lat: 9.0765,
    lng: 7.3986,
    lgas: [
      { name: "AMAC", lat: 9.0579, lng: 7.4951 },
      { name: "Bwari", lat: 9.2833, lng: 7.3833 },
      { name: "Gwagwalada", lat: 8.9433, lng: 7.0767 },
      { name: "Kuje", lat: 8.8794, lng: 7.2275 },
    ],
  },
];

export function resolveCoordinates(stateName: string, lgaName: string): { lat: number; lng: number } {
  const state = NIGERIA_LOCATIONS.find(
    (s) => s.name.toLowerCase() === stateName.trim().toLowerCase()
  );
  if (!state) return { lat: 12.0022, lng: 8.5920 };

  const lga = state.lgas.find(
    (l) => l.name.toLowerCase() === lgaName.trim().toLowerCase()
  );
  const jitter = () => (Math.random() - 0.5) * 0.003;
  return lga
    ? { lat: lga.lat + jitter(), lng: lga.lng + jitter() }
    : { lat: state.lat + jitter(), lng: state.lng + jitter() };
}
