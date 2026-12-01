"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { trips } from "@/data/index";

export default function TripsLedger() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  const sorted = [...trips].sort((a, b) => b.year - a.year);

  const close = () => setOpen(false);

  return (
    <div className="fixed top-4 left-4 z-50">
      {/* Toggle pill */}
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white/90 dark:bg-gray-900/90 backdrop-blur-md border border-gray-200 dark:border-gray-700 shadow-sm text-sm font-semibold text-gray-700 dark:text-gray-200 hover:bg-white dark:hover:bg-gray-900 transition-colors select-none"
        aria-expanded={open}
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 14 14"
          fill="currentColor"
          className="opacity-60"
        >
          <rect y="1" width="14" height="1.5" rx="0.75" />
          <rect y="6" width="14" height="1.5" rx="0.75" />
          <rect y="11" width="14" height="1.5" rx="0.75" />
        </svg>
        Trips
        <span className="text-[10px] opacity-50">{open ? "▲" : "▼"}</span>
      </button>

      {/* Ledger panel */}
      {open && (
        <div className="mt-2 w-56 max-h-[72vh] overflow-y-auto rounded-xl bg-white/95 dark:bg-gray-900/95 backdrop-blur-md border border-gray-200 dark:border-gray-700 shadow-lg py-2">
          {/* Site nav */}
          <div className="px-3 pb-2 mb-1 border-b border-gray-100 dark:border-gray-800 flex gap-3">
            <Link
              href="/"
              onClick={close}
              className={`text-xs font-semibold transition-colors ${
                pathname === "/"
                  ? "text-coral"
                  : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
              }`}
            >
              Home
            </Link>
            <Link
              href="/blog"
              onClick={close}
              className={`text-xs font-semibold transition-colors ${
                pathname.startsWith("/blog")
                  ? "text-coral"
                  : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-gray-100"
              }`}
            >
              Blog
            </Link>
          </div>

          {/* Trip list */}
          <ul>
            {sorted.map((trip) => {
              const isActive = pathname === `/trips/${trip.slug}`;
              return (
                <li key={trip.slug}>
                  <Link
                    href={`/trips/${trip.slug}`}
                    onClick={close}
                    className={`block px-3 py-1.5 transition-colors ${
                      isActive
                        ? "bg-coral/10 text-coral"
                        : "hover:bg-gray-50 dark:hover:bg-gray-800/60 text-gray-800 dark:text-gray-100"
                    }`}
                  >
                    <div className="flex items-baseline gap-2">
                      <span className="text-[10px] text-gray-400 dark:text-gray-500 tabular-nums w-7 flex-shrink-0">
                        {trip.year}
                      </span>
                      <span className="text-xs font-medium leading-snug">
                        {trip.title}
                      </span>
                    </div>
                    {trip.departureFrom && (
                      <div className="ml-9 flex items-center gap-1 mt-0.5">
                        <svg
                          width="18"
                          height="5"
                          className="opacity-30 flex-shrink-0"
                          aria-hidden="true"
                        >
                          <line
                            x1="0"
                            y1="2.5"
                            x2="18"
                            y2="2.5"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeDasharray="2.5 2"
                          />
                        </svg>
                        <span className="text-[10px] text-gray-400 dark:text-gray-500 opacity-80">
                          from {trip.departureFrom}
                        </span>
                      </div>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
