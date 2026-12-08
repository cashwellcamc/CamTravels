"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import * as d3 from "d3-geo";
import { feature } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import { trips } from "@/data/index";
import type { Trip } from "@/data/types";

const W = 960;
const H = 500;
const PAD = 8;

interface StopEntry {
  name: string;
  country: string;
  coords: [number, number];
  trips: Trip[];
}

interface DotEntry {
  glow: SVGCircleElement;
  dot: SVGCircleElement;
  country: string;
  isLived?: boolean;
  baseR: number;
  baseGlowR: number;
}

interface LivedLocation {
  name: string;
  country: string;
  coords: [number, number];
}

const LIVED_LOCATIONS: LivedLocation[] = [
  { name: "Brooklyn, NY",        country: "United States", coords: [-73.944,  40.678] },
  { name: "Los Angeles, CA",     country: "United States", coords: [-118.244, 34.052] },
  { name: "San Diego, CA",       country: "United States", coords: [-117.161, 32.716] },
  { name: "Richmond, VA",        country: "United States", coords: [-77.436,  37.541] },
  { name: "Alexandria, VA",      country: "United States", coords: [-77.047,  38.805] },
  { name: "Tucson, AZ",          country: "United States", coords: [-110.975, 32.223] },
  { name: "Puerto Vallarta, MX", country: "Mexico",        coords: [-105.230, 20.650] },
];

function buildStopIndex(): StopEntry[] {
  const map = new Map<string, StopEntry>();
  for (const trip of trips) {
    for (const stop of trip.stops) {
      const key = `${stop.coords[0]},${stop.coords[1]}`;
      if (!map.has(key)) {
        map.set(key, { name: stop.name, country: stop.country, coords: stop.coords, trips: [] });
      }
      const entry = map.get(key)!;
      if (!entry.trips.find((t) => t.slug === trip.slug)) {
        entry.trips.push(trip);
      }
    }
  }
  return Array.from(map.values());
}

interface Popup {
  cssX: number;
  cssY: number;
  entry: StopEntry;
}

interface Props {
  selectedCountry?: string | null;
  className?: string;
}

function getSvgMetrics(svgRect: DOMRect) {
  const scale = Math.min(svgRect.width / W, svgRect.height / H);
  const xOff = (svgRect.width - W * scale) / 2;
  const yOff = (svgRect.height - H * scale) / 2;
  return { scale, xOff, yOff };
}

function appendEl(parent: Element, tag: string, attrs: Record<string, string>): SVGElement {
  const el = document.createElementNS("http://www.w3.org/2000/svg", tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, v);
  parent.appendChild(el);
  return el as SVGElement;
}

export default function WorldMap({ selectedCountry = null, className }: Props) {
  const svgRef = useRef<SVGSVGElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const gRef = useRef<SVGGElement | null>(null);
  const xf = useRef({ x: 0, y: 0, k: 1 });
  const wasDrag = useRef(false);
  const [popup, setPopup] = useState<Popup | null>(null);
  const router = useRouter();
  const stopEntries = useRef(buildStopIndex());
  const dotRefs = useRef<DotEntry[]>([]);
  const selectedCountryRef = useRef<string | null>(null);

  const applyXf = useCallback(() => {
    if (!gRef.current) return;
    const { x, y, k } = xf.current;
    gRef.current.setAttribute("transform", `translate(${x},${y}) scale(${k})`);

    const sel = selectedCountryRef.current;
    for (const { glow, dot, country, isLived, baseR, baseGlowR } of dotRefs.current) {
      const isSelected = !!sel && country === sel;
      const isDimmed   = !!sel && country !== sel;
      const dotR    = isSelected ? (isLived ? 7 : 6.5) : baseR;
      const glowR   = isSelected ? (isLived ? 13 : 12) : baseGlowR;
      const glowOp  = isSelected ? "0.45" : (isDimmed ? "0.04" : (isLived ? "0.25" : "0.22"));
      dot.setAttribute("r", String(dotR / k));
      dot.setAttribute("stroke-width", String(1.5 / k));
      dot.setAttribute("opacity", isDimmed ? "0.12" : "1");
      glow.setAttribute("r", String(glowR / k));
      glow.setAttribute("opacity", glowOp);
    }
  }, []);

  const zoomAt = useCallback(
    (factor: number, cx: number, cy: number) => {
      const { x, y, k } = xf.current;
      const newK = Math.min(Math.max(k * factor, 1), 14);
      const f = newK / k;
      xf.current = { x: cx - (cx - x) * f, y: cy - (cy - y) * f, k: newK };
      applyXf();
    },
    [applyXf]
  );

  const zoomCenter = useCallback(
    (factor: number) => {
      zoomAt(factor, W / 2, H / 2);
    },
    [zoomAt]
  );

  const resetXf = useCallback(() => {
    xf.current = { x: 0, y: 0, k: 1 };
    applyXf();
  }, [applyXf]);

  // Pan/zoom interactions
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    let dragging = false;
    let lx = 0,
      ly = 0;
    let startX = 0,
      startY = 0;
    let pinchDist0 = 0,
      pinchK0 = 1;

    const toSvg = (cx: number, cy: number): [number, number] => {
      const r = svg.getBoundingClientRect();
      const { scale, xOff, yOff } = getSvgMetrics(r);
      return [(cx - r.left - xOff) / scale, (cy - r.top - yOff) / scale];
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const [mx, my] = toSvg(e.clientX, e.clientY);
      zoomAt(e.deltaY < 0 ? 1.25 : 1 / 1.25, mx, my);
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      dragging = true;
      wasDrag.current = false;
      lx = e.clientX;
      ly = e.clientY;
      startX = e.clientX;
      startY = e.clientY;
      svg.style.cursor = "grabbing";
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging) return;
      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      if (Math.sqrt(dx * dx + dy * dy) > 4) wasDrag.current = true;
      const [nx, ny] = toSvg(e.clientX, e.clientY);
      const [ox, oy] = toSvg(lx, ly);
      xf.current = { ...xf.current, x: xf.current.x + nx - ox, y: xf.current.y + ny - oy };
      lx = e.clientX;
      ly = e.clientY;
      applyXf();
    };
    const onMouseUp = () => {
      dragging = false;
      svg.style.cursor = "grab";
      requestAnimationFrame(() => {
        wasDrag.current = false;
      });
    };

    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length === 2) {
        pinchDist0 = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        pinchK0 = xf.current.k;
      } else {
        dragging = true;
        wasDrag.current = false;
        lx = e.touches[0].clientX;
        ly = e.touches[0].clientY;
        startX = lx;
        startY = ly;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      if (e.touches.length === 2) {
        const dist = Math.hypot(
          e.touches[0].clientX - e.touches[1].clientX,
          e.touches[0].clientY - e.touches[1].clientY
        );
        const mcx = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const mcy = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const [cmx, cmy] = toSvg(mcx, mcy);
        const targetK = Math.min(Math.max(pinchK0 * (dist / pinchDist0), 1), 14);
        const f = targetK / xf.current.k;
        xf.current = {
          x: cmx - (cmx - xf.current.x) * f,
          y: cmy - (cmy - xf.current.y) * f,
          k: targetK,
        };
        applyXf();
      } else if (dragging && e.touches.length === 1) {
        const dx = e.touches[0].clientX - startX;
        const dy = e.touches[0].clientY - startY;
        if (Math.sqrt(dx * dx + dy * dy) > 4) wasDrag.current = true;
        const [nx, ny] = toSvg(e.touches[0].clientX, e.touches[0].clientY);
        const [ox, oy] = toSvg(lx, ly);
        xf.current = { ...xf.current, x: xf.current.x + nx - ox, y: xf.current.y + ny - oy };
        lx = e.touches[0].clientX;
        ly = e.touches[0].clientY;
        applyXf();
      }
    };
    const onTouchEnd = () => {
      dragging = false;
      requestAnimationFrame(() => {
        wasDrag.current = false;
      });
    };

    const onDblClick = (e: MouseEvent) => {
      e.preventDefault();
      if (wasDrag.current) return;
      const [mx, my] = toSvg(e.clientX, e.clientY);
      zoomAt(2, mx, my);
    };

    svg.addEventListener("wheel", onWheel, { passive: false });
    svg.addEventListener("mousedown", onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup", onMouseUp);
    svg.addEventListener("dblclick", onDblClick);
    svg.addEventListener("touchstart", onTouchStart, { passive: true });
    svg.addEventListener("touchmove", onTouchMove, { passive: false });
    svg.addEventListener("touchend", onTouchEnd);
    svg.style.cursor = "grab";

    return () => {
      svg.removeEventListener("wheel", onWheel);
      svg.removeEventListener("mousedown", onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup", onMouseUp);
      svg.removeEventListener("dblclick", onDblClick);
      svg.removeEventListener("touchstart", onTouchStart);
      svg.removeEventListener("touchmove", onTouchMove);
      svg.removeEventListener("touchend", onTouchEnd);
    };
  }, [zoomAt, applyXf]);

  // Drawing
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    xf.current = { x: 0, y: 0, k: 1 };

    const draw = async () => {
      const topo = (await fetch(
        "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json"
      ).then((r) => r.json())) as Topology;

      const countries = feature(topo, topo.objects.countries as GeometryCollection);

      const projection = d3.geoMercator().fitExtent(
        [[PAD, PAD], [W - PAD, H - PAD]],
        { type: "MultiPoint", coordinates: [[-175, -60], [175, 83]] }
      );
      const pathGen = d3.geoPath().projection(projection);

      while (svg.firstChild) svg.removeChild(svg.firstChild);
      gRef.current = null;
      dotRefs.current = [];

      const clipId = `wm-${Math.random().toString(36).slice(2, 8)}`;
      const defs = appendEl(svg, "defs", {});
      const clip = appendEl(defs, "clipPath", { id: clipId });
      appendEl(clip, "rect", { width: String(W), height: String(H) });

      appendEl(svg, "rect", { width: String(W), height: String(H), class: "map-ocean" });

      const g = appendEl(svg, "g", { "clip-path": `url(#${clipId})` }) as SVGGElement;
      gRef.current = g;

      (countries.features as GeoJSON.Feature[]).forEach((feat) => {
        const d = pathGen(feat);
        if (!d) return;
        appendEl(g, "path", { d, class: "map-land" });
      });

      stopEntries.current.forEach((entry) => {
        const px = projection(entry.coords);
        if (!px) return;

        // Glow ring (non-interactive)
        const glow = appendEl(g, "circle", {
          cx: String(px[0]),
          cy: String(px[1]),
          r: "8",
          fill: "#10B981",
          opacity: "0.22",
          style: "pointer-events: none;",
        }) as SVGCircleElement;

        // Pin dot
        const dot = appendEl(g, "circle", {
          cx: String(px[0]),
          cy: String(px[1]),
          r: "4.5",
          fill: "#10B981",
          stroke: "white",
          "stroke-width": "1.5",
          style: "cursor: pointer;",
        }) as SVGCircleElement;

        dotRefs.current.push({ glow, dot, country: entry.country, baseR: 4.5, baseGlowR: 8 });

        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          if (wasDrag.current) return;

          if (entry.trips.length === 1) {
            router.push(`/trips/${entry.trips[0].slug}`);
            return;
          }

          // Multiple trips share this stop — show selection popup
          const svgEl = svgRef.current!;
          const containerEl = containerRef.current!;
          const svgRect = svgEl.getBoundingClientRect();
          const containerRect = containerEl.getBoundingClientRect();
          const { scale, xOff, yOff } = getSvgMetrics(svgRect);
          const cssX =
            (px[0] * xf.current.k + xf.current.x) * scale + xOff +
            (svgRect.left - containerRect.left);
          const cssY =
            (px[1] * xf.current.k + xf.current.y) * scale + yOff +
            (svgRect.top - containerRect.top);

          setPopup({ cssX, cssY, entry });
        });
      });

      // Lived-in location pins (blue)
      LIVED_LOCATIONS.forEach((loc) => {
        const px = projection(loc.coords);
        if (!px) return;

        const glow = appendEl(g, "circle", {
          cx: String(px[0]),
          cy: String(px[1]),
          r: "9",
          fill: "#3B82F6",
          opacity: "0.25",
          style: "pointer-events: none;",
        }) as SVGCircleElement;

        const dot = appendEl(g, "circle", {
          cx: String(px[0]),
          cy: String(px[1]),
          r: "5",
          fill: "#3B82F6",
          stroke: "white",
          "stroke-width": "1.5",
          style: "cursor: default;",
        }) as SVGCircleElement;

        dotRefs.current.push({ glow, dot, country: loc.country, isLived: true, baseR: 5, baseGlowR: 9 });

        dot.addEventListener("click", (e) => {
          e.stopPropagation();
          if (wasDrag.current) return;
          const svgEl = svgRef.current!;
          const containerEl = containerRef.current!;
          const svgRect = svgEl.getBoundingClientRect();
          const containerRect = containerEl.getBoundingClientRect();
          const { scale, xOff, yOff } = getSvgMetrics(svgRect);
          const cssX =
            (px[0] * xf.current.k + xf.current.x) * scale + xOff +
            (svgRect.left - containerRect.left);
          const cssY =
            (px[1] * xf.current.k + xf.current.y) * scale + yOff +
            (svgRect.top - containerRect.top);
          setPopup({ cssX, cssY, entry: { name: loc.name, country: loc.country, coords: loc.coords, trips: [] } });
        });
      });
      applyXf();
    };

    draw();
  }, [router, applyXf]);

  // Sync selected country into ref and re-apply transform (handles counter-scaling + highlight)
  useEffect(() => {
    selectedCountryRef.current = selectedCountry ?? null;
    applyXf();
  }, [selectedCountry, applyXf]);

  const btn = [
    "w-7 h-7 rounded-lg flex items-center justify-center",
    "bg-white/85 dark:bg-gray-800/85 backdrop-blur-sm",
    "border border-gray-200 dark:border-gray-600",
    "text-sm font-bold text-gray-700 dark:text-gray-200",
    "hover:bg-gray-100 dark:hover:bg-gray-700",
    "shadow-sm transition-colors",
  ].join(" ");

  return (
    <div
      ref={containerRef}
      className={["relative select-none w-full h-full", className].filter(Boolean).join(" ")}
      onClick={() => setPopup(null)}
    >
      <svg
        ref={svgRef}
        viewBox={`0 0 ${W} ${H}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full [touch-action:none]"
      />

      {/* Zoom controls */}
      <div className="absolute bottom-3 right-3 flex flex-col gap-1">
        <button
          onClick={(e) => { e.stopPropagation(); zoomCenter(1.5); }}
          className={btn}
          aria-label="Zoom in"
        >
          +
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); resetXf(); }}
          className={btn}
          aria-label="Reset"
        >
          ↺
        </button>
        <button
          onClick={(e) => { e.stopPropagation(); zoomCenter(1 / 1.5); }}
          className={btn}
          aria-label="Zoom out"
        >
          −
        </button>
      </div>

      {/* Map legend */}
      <div className="absolute bottom-3 left-3 flex flex-col gap-1 pointer-events-none">
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border border-gray-200 dark:border-gray-700">
          <svg width="10" height="10" viewBox="0 0 10 10">
            <circle cx="5" cy="5" r="4" fill="#10B981" stroke="white" strokeWidth="1.2" />
          </svg>
          <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium">Visited</span>
        </div>
        <div className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm border border-gray-200 dark:border-gray-700">
          <svg width="10" height="10" viewBox="0 0 10 10">
            <circle cx="5" cy="5" r="4" fill="#3B82F6" stroke="white" strokeWidth="1.2" />
          </svg>
          <span className="text-[10px] text-gray-500 dark:text-gray-400 font-medium">Lived</span>
        </div>
      </div>

      {/* Stop / lived popup */}
      {popup && (
        <div
          className="absolute z-10 bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-3 min-w-[172px]"
          style={{ left: popup.cssX + 10, top: popup.cssY + 10 }}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="text-xs font-bold text-gray-700 dark:text-gray-200 mb-2 px-1">
            {popup.entry.name}
          </div>
          {popup.entry.trips.length === 0 ? (
            <div className="flex items-center gap-1.5 px-2 py-1">
              <svg width="8" height="8" viewBox="0 0 8 8">
                <circle cx="4" cy="4" r="3.5" fill="#3B82F6" />
              </svg>
              <span className="text-xs text-blue-500 dark:text-blue-400">Lived here</span>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {popup.entry.trips.map((trip) => (
                <li key={trip.slug}>
                  <button
                    onClick={() => router.push(`/trips/${trip.slug}`)}
                    className="text-xs text-left w-full px-2 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors flex items-baseline gap-2"
                  >
                    <span className="text-gray-400 dark:text-gray-500 tabular-nums w-7 flex-shrink-0">
                      {trip.year}
                    </span>
                    {trip.title}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
