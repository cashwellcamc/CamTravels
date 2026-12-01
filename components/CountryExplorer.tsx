"use client";

import { useState } from "react";
import Link from "next/link";
import type { Trip } from "@/data/types";

interface Props {
  countryMap: Map<string, Trip[]>;
  selectedCountry: string | null;
  onSelect: (c: string | null) => void;
}

export default function CountryExplorer({ countryMap, selectedCountry, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const countries = Array.from(countryMap.keys()).sort();

  const toggle = (c: string) => {
    onSelect(selectedCountry === c ? null : c);
  };

  return (
    <div className="fixed top-14 left-4 z-40">
      {/* Toggle pill */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border border-gray-200 dark:border-gray-700 shadow-sm text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-900 transition-colors select-none"
        aria-expanded={open}
      >
        Countries
        <span className="text-[10px] opacity-50">{open ? "▲" : "▼"}</span>
      </button>

      {/* Panel */}
      {open && (
        <div className="mt-1.5 w-52 max-h-[calc(100svh-8rem)] overflow-y-auto rounded-xl bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border border-gray-200 dark:border-gray-700 shadow-lg p-2">
          <div className="text-[11px] font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-1.5 px-1">
            Countries visited
          </div>

          {countries.map((country) => {
            const tripList = countryMap.get(country)!;
            const isSelected = selectedCountry === country;
            return (
              <div key={country}>
                <button
                  onClick={() => toggle(country)}
                  className={[
                    "w-full text-left px-2 py-1 rounded-md text-xs transition-colors flex items-baseline justify-between gap-1",
                    isSelected
                      ? "bg-[#D85A30] text-white font-semibold"
                      : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800",
                  ].join(" ")}
                >
                  <span className="truncate">{country}</span>
                  <span
                    className={[
                      "text-[10px] shrink-0 tabular-nums",
                      isSelected ? "text-white/70" : "text-gray-400 dark:text-gray-500",
                    ].join(" ")}
                  >
                    {tripList.length}
                  </span>
                </button>

                {isSelected && (
                  <div className="ml-3 mt-0.5 mb-1 flex flex-col gap-0.5">
                    {tripList.map((trip) => (
                      <Link
                        key={trip.slug}
                        href={`/trips/${trip.slug}`}
                        className="text-[11px] text-gray-500 dark:text-gray-400 hover:text-[#D85A30] dark:hover:text-[#D85A30] transition-colors px-1 py-0.5 flex items-baseline gap-1.5"
                      >
                        <span className="text-gray-400 dark:text-gray-500 tabular-nums w-6 shrink-0">
                          {trip.year}
                        </span>
                        <span className="truncate">{trip.title}</span>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
