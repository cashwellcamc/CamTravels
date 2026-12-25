"use client";

import { useState, useMemo, useEffect } from "react";
import WorldMap from "@/components/WorldMap";
import TravelStats from "@/components/TravelStats";
import CountryExplorer from "@/components/CountryExplorer";
import TripPanel from "@/components/TripPanel";
import PhotoStrip from "@/components/PhotoStrip";
import { trips } from "@/data/index";
import type { Trip } from "@/data/types";

function buildCountryMap(): Map<string, Trip[]> {
  const map = new Map<string, Trip[]>();
  for (const trip of trips) {
    for (const stop of trip.stops) {
      if (!map.has(stop.country)) map.set(stop.country, []);
      const arr = map.get(stop.country)!;
      if (!arr.find((t) => t.slug === trip.slug)) arr.push(trip);
    }
  }
  return map;
}

export default function HomePage() {
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedTrip,    setSelectedTrip]    = useState<Trip | null>(null);
  const [showStats,       setShowStats]       = useState(false);
  const countryMap = useMemo(buildCountryMap, []);

  useEffect(() => {
    const handler = () => { setSelectedTrip(null); setSelectedCountry(null); };
    window.addEventListener("cam-home", handler);
    return () => window.removeEventListener("cam-home", handler);
  }, []);

  const handleSelectTrip = (trip: Trip | null) => {
    setSelectedTrip(trip);
    if (trip) setSelectedCountry(null);
  };

  return (
    <>
      <div className="relative h-[100svh] w-full overflow-hidden">
        <WorldMap
          selectedCountry={selectedCountry}
          selectedTrip={selectedTrip}
          onSelectTrip={handleSelectTrip}
          className="rounded-none"
        />

        <CountryExplorer
          countryMap={countryMap}
          selectedCountry={selectedCountry}
          onSelect={setSelectedCountry}
        />

        <TripPanel trip={selectedTrip} onClose={() => setSelectedTrip(null)} />

        {!selectedTrip && (
          <button
            onClick={() => setShowStats(true)}
            className="absolute bottom-4 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2 px-4 py-2 rounded-full bg-white/85 dark:bg-gray-900/85 backdrop-blur-sm border border-gray-200 dark:border-gray-700 shadow-sm text-xs font-semibold text-gray-600 dark:text-gray-300 hover:bg-white dark:hover:bg-gray-900 transition-colors"
          >
            World Explored
            <span className="opacity-60">↑</span>
          </button>
        )}
      </div>

      <PhotoStrip tripSlug={selectedTrip?.slug ?? null} />

      {showStats && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm"
          onClick={() => setShowStats(false)}
        >
          <div
            className="relative bg-white dark:bg-gray-900 rounded-2xl shadow-2xl border border-gray-200 dark:border-gray-700 p-6 mx-4 max-w-lg w-full max-h-[90svh] overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              onClick={() => setShowStats(false)}
              className="absolute top-3 right-3 w-7 h-7 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm"
              aria-label="Close"
            >
              ✕
            </button>
            <TravelStats trips={trips} />
          </div>
        </div>
      )}
    </>
  );
}
