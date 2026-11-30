"use client";

import React, { useEffect } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import { CommunityReport } from "@/lib/supabase";

interface SDGMapProps {
  reports: CommunityReport[];
  selectedReport: CommunityReport | null;
  onSelectReport: (report: CommunityReport) => void;
  center: [number, number];
}

// Create crisp SVG pin markers colored by status so we don't hit broken default Leaflet PNG paths
function createPinIcon(status: CommunityReport["status"], isSelected: boolean) {
  const fill =
    status === "verified" || status === "in_progress"
      ? "#059669" // Emerald green for verified proof
      : status === "resolved"
      ? "#64748b" // Slate for resolved
      : "#e11d48"; // Rose red for pending neighbor verification

  const size = isSelected ? 38 : 30;

  const svg = `
    <svg xmlns="http://w3.org" width="${size}" height="${size}" viewBox="0 0 24 24" fill="${fill}" stroke="#ffffff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
      <circle cx="12" cy="10" r="3" fill="#ffffff"/>
    </svg>
  `;

  return L.divIcon({
    html: svg,
    className: "custom-sdg-pin",
    iconSize: [size, size],
    iconAnchor: [size / 2, size],
    popupAnchor: [0, -size],
  });
}

// Smoothly flies the map when a user clicks a report card or changes State filter
function MapCameraController({
  center,
  selectedReport,
}: {
  center: [number, number];
  selectedReport: CommunityReport | null;
}) {
  const map = useMap();

  useEffect(() => {
    if (selectedReport) {
      map.flyTo([selectedReport.latitude, selectedReport.longitude], 14, {
        duration: 0.8,
      });
    } else {
      map.flyTo(center, 11, { duration: 0.8 });
    }
  }, [center, selectedReport, map]);

  return null;
}

export default function SDGMap({
  reports,
  selectedReport,
  onSelectReport,
  center,
}: SDGMapProps) {
  return (
    <div className="w-full h-full rounded-2xl overflow-hidden border border-slate-200 shadow-sm relative z-0">
      <MapContainer
        center={center}
        zoom={11}
        scrollWheelZoom={true}
        className="w-full h-full min-h-105"
      >
        <TileLayer
          attribution='&copy; <a href="https://openstreetmap.org">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <MapCameraController center={center} selectedReport={selectedReport} />

        {reports.map((report) => {
          const isSelected = selectedReport?.id === report.id;
          return (
            <Marker
              key={report.id}
              position={[report.latitude, report.longitude]}
              icon={createPinIcon(report.status, isSelected)}
              eventHandlers={{
                click: () => onSelectReport(report),
              }}
            >
              <Popup>
                <div className="space-y-1 max-w-55">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-sky-700">
                    {report.lga}, {report.state}
                  </span>
                  <h4 className="font-bold text-slate-900 text-sm leading-tight">
                    {report.title}
                  </h4>
                  <p className="text-xs text-slate-600 line-clamp-2">
                    {report.description}
                  </p>
                  <div className="pt-1 text-[11px] font-semibold text-emerald-700">
                    {report.verification_count} neighbor verifications • {report.status.toUpperCase()}
                  </div>
                </div>
              </Popup>
            </Marker>
          );
        })}
      </MapContainer>
    </div>
  );
}
