"use client";

import { useEffect, useRef } from "react";
import type { Trip } from "@/data/types";
import LegList from "./LegList";

type LegendItem = { label: string; color: string; dash?: string };

function buildLegend(trip: Trip): LegendItem[] {
  const modes = new Set(trip.legs.map(l => l.mode));
  const items: LegendItem[] = [];
  if (trip.departureFrom)
    items.push({ label: `From ${trip.departureFrom}`, color: "#888780", dash: "3 5" });
  if (modes.has("flight"))
    items.push({ label: "Flight", color: "#D85A30", dash: "6 3" });
  if (modes.has("bus") || modes.has("train") || modes.has("ferry"))
    items.push({ label: "Bus / Train / Ferry", color: "#1D9E75" });
  if (modes.has("car"))
    items.push({ label: "Drive", color: "#6366F1" });
  if (modes.has("cruise"))
    items.push({ label: "Cruise", color: "#0EA5E9" });
  if (trip.legs.some(l => l.upcoming))
    items.push({ label: "Upcoming", color: "#888780", dash: "4 4" });
  return items;
}

interface Props {
  trip: Trip | null;
  onClose: () => void;
}

export default function TripPanel({ trip, onClose }: Props) {
  const panelRef = useRef<HTMLDivElement>(null);
  const dragRef  = useRef({ dragging: false, startX: 0, startY: 0, panelX: 0, panelY: 0 });

  // Reset to default position whenever the trip changes
  useEffect(() => {
    const panel = panelRef.current;
    if (!panel) return;
    panel.style.left   = "";
    panel.style.bottom = "";
    panel.style.right  = "12px";
    panel.style.top    = "60px";
  }, [trip?.slug]);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      if (!dragRef.current.dragging || !panelRef.current) return;
      panelRef.current.style.left  = `${dragRef.current.panelX + e.clientX - dragRef.current.startX}px`;
      panelRef.current.style.top   = `${dragRef.current.panelY + e.clientY - dragRef.current.startY}px`;
      panelRef.current.style.right = "auto";
    };
    const onUp = () => { dragRef.current.dragging = false; };
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup",   onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup",   onUp);
    };
  }, []);

  const startDrag = (e: React.MouseEvent) => {
    if (!panelRef.current) return;
    const rect = panelRef.current.getBoundingClientRect();
    dragRef.current = { dragging: true, startX: e.clientX, startY: e.clientY, panelX: rect.left, panelY: rect.top };
    e.preventDefault();
  };

  if (!trip) return null;

  const legend   = buildLegend(trip);
  const countries = [...new Set(trip.stops.map(s => s.country))].join(", ");

  return (
    <div
      ref={panelRef}
      className="fixed z-30 w-64 max-h-[80vh] flex flex-col bg-white dark:bg-gray-900 rounded-xl border border-gray-200 dark:border-gray-700 shadow-xl select-none"
      style={{ top: 60, right: 12 }}
    >
      {/* Drag handle */}
      <div
        className="cursor-move px-4 py-3 border-b border-gray-100 dark:border-gray-800 flex-shrink-0 flex items-start justify-between gap-2"
        onMouseDown={startDrag}
      >
        <div className="min-w-0">
          <div className="text-xs font-semibold text-gray-400 dark:text-gray-500">{trip.year}</div>
          <div className="text-sm font-bold leading-tight truncate">{trip.title}</div>
          <div className="text-xs text-gray-500 dark:text-gray-400 mt-0.5 truncate">{countries}</div>
        </div>
        <button
          onMouseDown={e => e.stopPropagation()}
          onClick={onClose}
          className="w-6 h-6 flex-shrink-0 flex items-center justify-center rounded-full text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-xs mt-0.5"
          aria-label="Close"
        >
          ✕
        </button>
      </div>

      {/* Scrollable body */}
      <div className="overflow-y-auto flex-1 p-4">
        <LegList trip={trip} />
        {legend.length > 0 && (
          <div className="mt-6 space-y-2">
            <h3 className="text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wider mb-2">
              Legend
            </h3>
            {legend.map(item => (
              <div key={item.label} className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                <svg width="28" height="10" aria-hidden="true">
                  <line x1="0" y1="5" x2="28" y2="5" stroke={item.color} strokeWidth="2" strokeDasharray={item.dash} />
                </svg>
                {item.label}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
