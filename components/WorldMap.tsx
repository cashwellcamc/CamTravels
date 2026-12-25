"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import * as d3 from "d3-geo";
import { feature, mesh } from "topojson-client";
import type { Topology, GeometryCollection } from "topojson-specification";
import { trips } from "@/data/index";
import type { Trip } from "@/data/types";

const W = 960;
const H = 500;
const PAD = 8;

const MODE_COLOR: Record<string, string> = {
  flight: "#D85A30",
  bus: "#1D9E75", train: "#1D9E75", ferry: "#1D9E75",
  car: "#6366F1",
  cruise: "#0EA5E9",
};

const DEPARTURE_COORDS: Record<string, [number, number]> = {
  "NYC":       [ -74.006,  40.713],
  "DC":        [ -77.037,  38.907],
  "Dulles":    [ -77.455,  38.954],
  "San Diego": [-117.161,  32.716],
  "Richmond":  [ -77.436,  37.541],
};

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
  { name: "Oscoda, MI",          country: "United States", coords: [-83.330,  44.420] },
  { name: "Maryland",            country: "United States", coords: [-76.612,  39.291] },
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
  selectedTrip?: Trip | null;
  onSelectTrip?: (trip: Trip | null) => void;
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

export default function WorldMap({
  selectedCountry = null,
  selectedTrip = null,
  onSelectTrip,
  className,
}: Props) {
  const svgRef        = useRef<SVGSVGElement>(null);
  const containerRef  = useRef<HTMLDivElement>(null);
  const gRef          = useRef<SVGGElement | null>(null);
  const xf            = useRef({ x: 0, y: 0, k: 1 });
  const wasDrag       = useRef(false);
  const [popup, setPopup] = useState<Popup | null>(null);
  const stopEntries   = useRef(buildStopIndex());
  const dotRefs       = useRef<DotEntry[]>([]);
  const selectedCountryRef = useRef<string | null>(null);
  const onSelectTripRef    = useRef(onSelectTrip);

  // Animation
  const animFrameRef = useRef<number | null>(null);

  // Trip overlay refs
  type ProjFn = (c: [number, number]) => [number, number] | null;
  const projectionRef    = useRef<ProjFn | null>(null);
  const pathGenRef       = useRef<ReturnType<typeof d3.geoPath> | null>(null);
  const tripGroupRef     = useRef<SVGGElement | null>(null);
  const tripCityDotRefs  = useRef<SVGCircleElement[]>([]);
  const tripLabelRefs    = useRef<SVGTextElement[]>([]);
  const tripLineRefs     = useRef<SVGPathElement[]>([]);
  const [mapReady, setMapReady] = useState(false);

  useEffect(() => { onSelectTripRef.current = onSelectTrip; }, [onSelectTrip]);

  const applyXf = useCallback(() => {
    if (!gRef.current) return;
    const { x, y, k } = xf.current;
    gRef.current.setAttribute("transform", `translate(${x},${y}) scale(${k})`);

    const sel = selectedCountryRef.current;
    for (const { glow, dot, country, isLived, baseR, baseGlowR } of dotRefs.current) {
      const isSelected = !!sel && country === sel;
      const isDimmed   = !!sel && country !== sel;
      const dotR   = isSelected ? (isLived ? 7 : 6.5) : baseR;
      const glowR  = isSelected ? (isLived ? 13 : 12) : baseGlowR;
      const glowOp = isSelected ? "0.45" : (isDimmed ? "0.04" : (isLived ? "0.25" : "0.22"));
      dot.setAttribute("r",            String(dotR  / k));
      dot.setAttribute("stroke-width", String(1.5   / k));
      dot.setAttribute("opacity", isDimmed ? "0.12" : "1");
      glow.setAttribute("r",       String(glowR  / k));
      glow.setAttribute("opacity", glowOp);
    }

    // Counter-scale trip overlay elements so they stay readable at any zoom
    for (const dot of tripCityDotRefs.current) {
      const baseR = parseFloat(dot.getAttribute("data-r") ?? "4");
      dot.setAttribute("r",            String(baseR / k));
      dot.setAttribute("stroke-width", String(1.5   / k));
    }
    // Hide labels when zoomed out to avoid crowding; counter-scale when visible.
    const labelsVisible = k >= 1.5;
    for (const lbl of tripLabelRefs.current) {
      lbl.setAttribute("visibility", labelsVisible ? "visible" : "hidden");
      if (labelsVisible) {
        const ox = parseFloat(lbl.getAttribute("data-ox") ?? "0");
        const oy = parseFloat(lbl.getAttribute("data-oy") ?? "0");
        const dx = parseFloat(lbl.getAttribute("data-dx") ?? "8");
        const dy = parseFloat(lbl.getAttribute("data-dy") ?? "4");
        lbl.setAttribute("x",         String(ox + dx / k));
        lbl.setAttribute("y",         String(oy + dy / k));
        lbl.setAttribute("font-size", String(10  / k));
      }
    }
    for (const line of tripLineRefs.current) {
      line.setAttribute("stroke-width", String(2 / k));
    }
  }, []);

  const zoomAt = useCallback((factor: number, cx: number, cy: number) => {
    const { x, y, k } = xf.current;
    const newK = Math.min(Math.max(k * factor, 1), 14);
    const f = newK / k;
    xf.current = { x: cx - (cx - x) * f, y: cy - (cy - y) * f, k: newK };
    applyXf();
  }, [applyXf]);

  const zoomCenter = useCallback((factor: number) => {
    zoomAt(factor, W / 2, H / 2);
  }, [zoomAt]);

  const resetXf = useCallback(() => {
    xf.current = { x: 0, y: 0, k: 1 };
    applyXf();
  }, [applyXf]);

  const animateTo = useCallback((targetX: number, targetY: number, targetK: number, duration = 650) => {
    if (animFrameRef.current !== null) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    const startX = xf.current.x;
    const startY = xf.current.y;
    const startK = xf.current.k;
    const startTime = performance.now();
    const ease = (t: number) => t < 0.5 ? 2 * t * t : -1 + (4 - 2 * t) * t;

    const step = (now: number) => {
      const t = Math.min((now - startTime) / duration, 1);
      const e = ease(t);
      xf.current = {
        x: startX + (targetX - startX) * e,
        y: startY + (targetY - startY) * e,
        k: startK + (targetK - startK) * e,
      };
      applyXf();
      if (t < 1) {
        animFrameRef.current = requestAnimationFrame(step);
      } else {
        animFrameRef.current = null;
      }
    };
    animFrameRef.current = requestAnimationFrame(step);
  }, [applyXf]);

  const zoomToBounds = useCallback((bounds: [[number, number], [number, number]]) => {
    const proj = projectionRef.current;
    if (!proj) return;
    const [[minLon, minLat], [maxLon, maxLat]] = bounds;
    const corners: [number, number][] = [
      [minLon, minLat], [maxLon, minLat],
      [minLon, maxLat], [maxLon, maxLat],
    ];
    const pts = corners.map(c => proj(c)).filter(Boolean) as [number, number][];
    if (!pts.length) return;
    const xs = pts.map(p => p[0]);
    const ys = pts.map(p => p[1]);
    const pad = 50;
    const contentW = Math.max(...xs) - Math.min(...xs);
    const contentH = Math.max(...ys) - Math.min(...ys);
    if (contentW <= 0 || contentH <= 0) return;
    const scale = Math.max(1, Math.min(14,
      Math.min((W - 2 * pad) / contentW, (H - 2 * pad) / contentH)
    ));
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
    const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    animateTo(W / 2 - cx * scale, H / 2 - cy * scale, scale);
  }, [animateTo]);

  // Draw / clear trip overlay whenever selectedTrip changes
  useEffect(() => {
    if (!mapReady) return;
    const proj = projectionRef.current;
    const g    = gRef.current;

    // Remove old overlay
    if (tripGroupRef.current) { tripGroupRef.current.remove(); tripGroupRef.current = null; }
    tripCityDotRefs.current = [];
    tripLabelRefs.current   = [];
    tripLineRefs.current    = [];

    if (!selectedTrip) {
      animateTo(0, 0, 1, 500);
      return;
    }

    if (!proj || !g) return;

    const tg = document.createElementNS("http://www.w3.org/2000/svg", "g") as SVGGElement;
    tripGroupRef.current = tg;
    g.appendChild(tg);

    const getStopPx = (name: string): [number, number] | null => {
      const stop = selectedTrip.stops.find(s => s.name === name);
      return stop ? proj(stop.coords) : null;
    };

    // Legs
    for (const leg of selectedTrip.legs) {
      const color = leg.upcoming ? "#888780" : (MODE_COLOR[leg.mode] ?? "#888");
      const dash  = leg.upcoming ? "4 4" : leg.mode === "flight" ? "6 3" : "none";

      let d = "";
      if (leg.mode === "flight" && pathGenRef.current) {
        // Great circle via d3 — correctly handles antimeridian (trans-Pacific routes split at ±180°)
        const fromStop = selectedTrip.stops.find(s => s.name === leg.from);
        const toStop   = selectedTrip.stops.find(s => s.name === leg.to);
        if (fromStop && toStop) {
          d = pathGenRef.current({ type: "LineString", coordinates: [fromStop.coords, toStop.coords] } as GeoJSON.LineString) ?? "";
        }
      } else {
        const fromPx = getStopPx(leg.from);
        const toPx   = getStopPx(leg.to);
        if (fromPx && toPx) d = `M ${fromPx[0]} ${fromPx[1]} L ${toPx[0]} ${toPx[1]}`;
      }
      if (!d) continue;

      const path = document.createElementNS("http://www.w3.org/2000/svg", "path") as SVGPathElement;
      path.setAttribute("fill",   "none");
      path.setAttribute("stroke", color);
      path.setAttribute("stroke-width", "2");
      path.setAttribute("d", d);
      if (dash !== "none") path.setAttribute("stroke-dasharray", dash);
      path.setAttribute("style", "pointer-events:none");
      tg.appendChild(path);
      tripLineRefs.current.push(path);
    }

    // City dots + labels
    for (const stop of selectedTrip.stops) {
      const px = proj(stop.coords);
      if (!px) continue;

      const dot = document.createElementNS("http://www.w3.org/2000/svg", "circle") as SVGCircleElement;
      dot.setAttribute("cx",           String(px[0]));
      dot.setAttribute("cy",           String(px[1]));
      dot.setAttribute("r",            "4");
      dot.setAttribute("data-r",       "4");
      dot.setAttribute("fill",         "white");
      dot.setAttribute("stroke",        "#555");
      dot.setAttribute("stroke-width", "1.5");
      dot.setAttribute("style",        "pointer-events:none");
      tg.appendChild(dot);
      tripCityDotRefs.current.push(dot);

      const [dx, dy] = stop.labelOffset ?? [8, 4];
      const anchor   = stop.labelAnchor ?? "start";
      const lbl = document.createElementNS("http://www.w3.org/2000/svg", "text") as SVGTextElement;
      lbl.setAttribute("data-ox",     String(px[0]));
      lbl.setAttribute("data-oy",     String(px[1]));
      lbl.setAttribute("data-dx",     String(dx));
      lbl.setAttribute("data-dy",     String(dy));
      lbl.setAttribute("x",           String(px[0] + dx));
      lbl.setAttribute("y",           String(px[1] + dy));
      lbl.setAttribute("font-size",   "10");
      lbl.setAttribute("font-weight", "700");
      lbl.setAttribute("text-anchor", anchor);
      lbl.setAttribute("class", "map-label");
      lbl.setAttribute("style", "pointer-events:none");
      lbl.textContent = stop.name;
      tg.appendChild(lbl);
      tripLabelRefs.current.push(lbl);
    }

    // Departure flight — single origin dot+label plus one arc per segment (supports via waypoints)
    if (selectedTrip.departureFrom) {
      const originCoords = DEPARTURE_COORDS[selectedTrip.departureFrom];
      const firstStop    = selectedTrip.stops[0];
      if (originCoords && firstStop) {
        const waypoints: [number, number][] = [
          originCoords,
          ...(selectedTrip.departureVia ?? []),
          firstStop.coords,
        ];

        const drawDepArc = (a: [number, number], b: [number, number]) => {
          if (!pathGenRef.current) return;
          const dStr = pathGenRef.current({ type: "LineString", coordinates: [a, b] } as GeoJSON.LineString) ?? "";
          if (!dStr) return;
          const p = document.createElementNS("http://www.w3.org/2000/svg", "path") as SVGPathElement;
          p.setAttribute("fill",             "none");
          p.setAttribute("stroke",           "#888780");
          p.setAttribute("stroke-width",     "1.5");
          p.setAttribute("stroke-dasharray", "3 5");
          p.setAttribute("opacity",          "0.65");
          p.setAttribute("d",                dStr);
          p.setAttribute("style",            "pointer-events:none");
          tg.appendChild(p);
          tripLineRefs.current.push(p);
        };

        for (let i = 0; i < waypoints.length - 1; i++) {
          drawDepArc(waypoints[i], waypoints[i + 1]);
        }

        // Via waypoint dots
        for (const via of selectedTrip.departureVia ?? []) {
          const viaPx = proj(via);
          if (!viaPx) continue;
          const viaDot = document.createElementNS("http://www.w3.org/2000/svg", "circle") as SVGCircleElement;
          viaDot.setAttribute("cx",           String(viaPx[0]));
          viaDot.setAttribute("cy",           String(viaPx[1]));
          viaDot.setAttribute("r",            "3");
          viaDot.setAttribute("data-r",       "3");
          viaDot.setAttribute("fill",         "none");
          viaDot.setAttribute("stroke",        "#888780");
          viaDot.setAttribute("stroke-width", "1.5");
          viaDot.setAttribute("opacity",      "0.75");
          viaDot.setAttribute("style",        "pointer-events:none");
          tg.appendChild(viaDot);
          tripCityDotRefs.current.push(viaDot);
        }

        // Origin dot + label
        const originPx = proj(originCoords);
        if (originPx) {
          const depDot = document.createElementNS("http://www.w3.org/2000/svg", "circle") as SVGCircleElement;
          depDot.setAttribute("cx",           String(originPx[0]));
          depDot.setAttribute("cy",           String(originPx[1]));
          depDot.setAttribute("r",            "3");
          depDot.setAttribute("data-r",       "3");
          depDot.setAttribute("fill",         "none");
          depDot.setAttribute("stroke",        "#888780");
          depDot.setAttribute("stroke-width", "1.5");
          depDot.setAttribute("opacity",      "0.75");
          depDot.setAttribute("style",        "pointer-events:none");
          tg.appendChild(depDot);
          tripCityDotRefs.current.push(depDot);

          const depLbl = document.createElementNS("http://www.w3.org/2000/svg", "text") as SVGTextElement;
          depLbl.setAttribute("data-ox",     String(originPx[0]));
          depLbl.setAttribute("data-oy",     String(originPx[1]));
          depLbl.setAttribute("data-dx",     "8");
          depLbl.setAttribute("data-dy",     "4");
          depLbl.setAttribute("x",           String(originPx[0] + 8));
          depLbl.setAttribute("y",           String(originPx[1] + 4));
          depLbl.setAttribute("font-size",   "10");
          depLbl.setAttribute("font-weight", "400");
          depLbl.setAttribute("text-anchor", "start");
          depLbl.setAttribute("opacity",     "0.6");
          depLbl.setAttribute("class",       "map-label-muted");
          depLbl.setAttribute("style",       "pointer-events:none");
          depLbl.textContent = selectedTrip.departureFrom;
          tg.appendChild(depLbl);
          tripLabelRefs.current.push(depLbl);
        }
      }
    }

    zoomToBounds(selectedTrip.bounds);
  }, [selectedTrip, mapReady, applyXf, animateTo, zoomToBounds]);

  // Pan / zoom interactions
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    let dragging = false;
    let lx = 0, ly = 0, startX = 0, startY = 0;
    let pinchDist0 = 0, pinchK0 = 1;

    const toSvg = (cx: number, cy: number): [number, number] => {
      const r = svg.getBoundingClientRect();
      const { scale, xOff, yOff } = getSvgMetrics(r);
      return [(cx - r.left - xOff) / scale, (cy - r.top - yOff) / scale];
    };

    const cancelAnim = () => {
      if (animFrameRef.current !== null) {
        cancelAnimationFrame(animFrameRef.current);
        animFrameRef.current = null;
      }
    };

    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      cancelAnim();
      const [mx, my] = toSvg(e.clientX, e.clientY);
      zoomAt(e.deltaY < 0 ? 1.25 : 1 / 1.25, mx, my);
    };

    const onMouseDown = (e: MouseEvent) => {
      if (e.button !== 0) return;
      cancelAnim();
      dragging = true; wasDrag.current = false;
      lx = e.clientX; ly = e.clientY;
      startX = e.clientX; startY = e.clientY;
      svg.style.cursor = "grabbing";
    };
    const onMouseMove = (e: MouseEvent) => {
      if (!dragging) return;
      if (Math.sqrt((e.clientX - startX) ** 2 + (e.clientY - startY) ** 2) > 4) wasDrag.current = true;
      const [nx, ny] = toSvg(e.clientX, e.clientY);
      const [ox, oy] = toSvg(lx, ly);
      xf.current = { ...xf.current, x: xf.current.x + nx - ox, y: xf.current.y + ny - oy };
      lx = e.clientX; ly = e.clientY;
      applyXf();
    };
    const onMouseUp = () => {
      dragging = false;
      svg.style.cursor = "grab";
      requestAnimationFrame(() => { wasDrag.current = false; });
    };

    const onTouchStart = (e: TouchEvent) => {
      cancelAnim();
      if (e.touches.length === 2) {
        pinchDist0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        pinchK0 = xf.current.k;
      } else {
        dragging = true; wasDrag.current = false;
        lx = e.touches[0].clientX; ly = e.touches[0].clientY;
        startX = lx; startY = ly;
      }
    };
    const onTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      if (e.touches.length === 2) {
        const dist = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
        const mcx  = (e.touches[0].clientX + e.touches[1].clientX) / 2;
        const mcy  = (e.touches[0].clientY + e.touches[1].clientY) / 2;
        const [cmx, cmy] = toSvg(mcx, mcy);
        const targetK = Math.min(Math.max(pinchK0 * (dist / pinchDist0), 1), 14);
        const f = targetK / xf.current.k;
        xf.current = { x: cmx - (cmx - xf.current.x) * f, y: cmy - (cmy - xf.current.y) * f, k: targetK };
        applyXf();
      } else if (dragging && e.touches.length === 1) {
        if (Math.sqrt((e.touches[0].clientX - startX) ** 2 + (e.touches[0].clientY - startY) ** 2) > 4) wasDrag.current = true;
        const [nx, ny] = toSvg(e.touches[0].clientX, e.touches[0].clientY);
        const [ox, oy] = toSvg(lx, ly);
        xf.current = { ...xf.current, x: xf.current.x + nx - ox, y: xf.current.y + ny - oy };
        lx = e.touches[0].clientX; ly = e.touches[0].clientY;
        applyXf();
      }
    };
    const onTouchEnd = () => {
      dragging = false;
      requestAnimationFrame(() => { wasDrag.current = false; });
    };
    const onDblClick = (e: MouseEvent) => {
      e.preventDefault();
      if (wasDrag.current) return;
      const [mx, my] = toSvg(e.clientX, e.clientY);
      zoomAt(2, mx, my);
    };

    svg.addEventListener("wheel",      onWheel,      { passive: false });
    svg.addEventListener("mousedown",  onMouseDown);
    window.addEventListener("mousemove", onMouseMove);
    window.addEventListener("mouseup",   onMouseUp);
    svg.addEventListener("dblclick",   onDblClick);
    svg.addEventListener("touchstart", onTouchStart, { passive: true });
    svg.addEventListener("touchmove",  onTouchMove,  { passive: false });
    svg.addEventListener("touchend",   onTouchEnd);
    svg.style.cursor = "grab";

    return () => {
      svg.removeEventListener("wheel",      onWheel);
      svg.removeEventListener("mousedown",  onMouseDown);
      window.removeEventListener("mousemove", onMouseMove);
      window.removeEventListener("mouseup",   onMouseUp);
      svg.removeEventListener("dblclick",   onDblClick);
      svg.removeEventListener("touchstart", onTouchStart);
      svg.removeEventListener("touchmove",  onTouchMove);
      svg.removeEventListener("touchend",   onTouchEnd);
    };
  }, [zoomAt, applyXf]);

  // Initial map draw
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;

    xf.current = { x: 0, y: 0, k: 1 };

    const draw = async () => {
      const topo = (await fetch(
        "https://cdn.jsdelivr.net/npm/world-atlas@2/countries-50m.json"
      ).then(r => r.json())) as Topology;

      const countries  = feature(topo, topo.objects.countries as GeometryCollection);
      const projection = d3.geoMercator().fitExtent(
        [[PAD, PAD], [W - PAD, H - PAD]],
        { type: "MultiPoint", coordinates: [[-175, -60], [175, 83]] }
      );
      const pathGen = d3.geoPath().projection(projection);

      projectionRef.current = (coords: [number, number]) =>
        projection(coords) as [number, number] | null;
      pathGenRef.current = pathGen;

      while (svg.firstChild) svg.removeChild(svg.firstChild);
      gRef.current = null;
      dotRefs.current = [];
      tripGroupRef.current = null;
      tripCityDotRefs.current = [];
      tripLabelRefs.current   = [];
      tripLineRefs.current    = [];

      const clipId = `wm-${Math.random().toString(36).slice(2, 8)}`;
      const defs = appendEl(svg, "defs", {});
      const clip = appendEl(defs, "clipPath", { id: clipId });
      appendEl(clip, "rect", { width: String(W), height: String(H) });

      appendEl(svg, "rect", { width: String(W), height: String(H), class: "map-ocean" });

      const g = appendEl(svg, "g", { "clip-path": `url(#${clipId})` }) as SVGGElement;
      gRef.current = g;

      (countries.features as GeoJSON.Feature[]).forEach(feat => {
        const d = pathGen(feat);
        if (d) appendEl(g, "path", { d, class: "map-land", "vector-effect": "non-scaling-stroke" });
      });

      // Placeholder group for US state borders — inserted here so they sit above land fills but below pins
      const stateGroup = appendEl(g, "g", {}) as SVGGElement;

      // Fetch US states independently so a failure doesn't break the world map
      fetch("https://cdn.jsdelivr.net/npm/us-atlas@3/states-10m.json")
        .then(r => r.json())
        .then((usJson: unknown) => {
          const usTopo    = usJson as Topology;
          const stateMesh = mesh(usTopo, usTopo.objects.states as GeometryCollection, (a, b) => a !== b);
          const stateD    = pathGen(stateMesh as GeoJSON.GeometryObject);
          if (stateD) appendEl(stateGroup, "path", { d: stateD, class: "map-state-border", "vector-effect": "non-scaling-stroke" });
        })
        .catch(() => { /* state lines optional — world map still works */ });

      // Visited stop pins
      stopEntries.current.forEach(entry => {
        const px = projection(entry.coords);
        if (!px) return;

        const glow = appendEl(g, "circle", {
          cx: String(px[0]), cy: String(px[1]), r: "8",
          fill: "#10B981", opacity: "0.22", style: "pointer-events:none",
        }) as SVGCircleElement;

        const dot = appendEl(g, "circle", {
          cx: String(px[0]), cy: String(px[1]), r: "4.5",
          fill: "#10B981", stroke: "white", "stroke-width": "1.5",
          style: "cursor:pointer",
        }) as SVGCircleElement;

        dotRefs.current.push({ glow, dot, country: entry.country, baseR: 4.5, baseGlowR: 8 });

        dot.addEventListener("click", e => {
          e.stopPropagation();
          if (wasDrag.current) return;

          if (entry.trips.length === 1) {
            onSelectTripRef.current?.(entry.trips[0]);
            return;
          }

          const svgEl       = svgRef.current!;
          const containerEl = containerRef.current!;
          const svgRect     = svgEl.getBoundingClientRect();
          const contRect    = containerEl.getBoundingClientRect();
          const { scale, xOff, yOff } = getSvgMetrics(svgRect);
          setPopup({
            cssX: (px[0] * xf.current.k + xf.current.x) * scale + xOff + (svgRect.left - contRect.left),
            cssY: (px[1] * xf.current.k + xf.current.y) * scale + yOff + (svgRect.top  - contRect.top),
            entry,
          });
        });
      });

      // Lived-in pins
      LIVED_LOCATIONS.forEach(loc => {
        const px = projection(loc.coords);
        if (!px) return;

        const glow = appendEl(g, "circle", {
          cx: String(px[0]), cy: String(px[1]), r: "9",
          fill: "#3B82F6", opacity: "0.25", style: "pointer-events:none",
        }) as SVGCircleElement;

        const dot = appendEl(g, "circle", {
          cx: String(px[0]), cy: String(px[1]), r: "5",
          fill: "#3B82F6", stroke: "white", "stroke-width": "1.5",
          style: "cursor:default",
        }) as SVGCircleElement;

        dotRefs.current.push({ glow, dot, country: loc.country, isLived: true, baseR: 5, baseGlowR: 9 });

        dot.addEventListener("click", e => {
          e.stopPropagation();
          if (wasDrag.current) return;
          const svgEl       = svgRef.current!;
          const containerEl = containerRef.current!;
          const svgRect     = svgEl.getBoundingClientRect();
          const contRect    = containerEl.getBoundingClientRect();
          const { scale, xOff, yOff } = getSvgMetrics(svgRect);
          setPopup({
            cssX: (px[0] * xf.current.k + xf.current.x) * scale + xOff + (svgRect.left - contRect.left),
            cssY: (px[1] * xf.current.k + xf.current.y) * scale + yOff + (svgRect.top  - contRect.top),
            entry: { name: loc.name, country: loc.country, coords: loc.coords, trips: [] },
          });
        });
      });

      applyXf();
      setMapReady(true);
    };

    draw();
  }, [applyXf]);

  // Sync selected country highlight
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
        shapeRendering="geometricPrecision"
        className="w-full h-full [touch-action:none]"
      />

      {/* Zoom controls */}
      <div className="absolute bottom-3 right-3 flex flex-col gap-1 z-10">
        <button onClick={e => { e.stopPropagation(); zoomCenter(1.5); }}   className={btn} aria-label="Zoom in">+</button>
        <button onClick={e => { e.stopPropagation(); resetXf(); }}         className={btn} aria-label="Reset">↺</button>
        <button onClick={e => { e.stopPropagation(); zoomCenter(1/1.5); }} className={btn} aria-label="Zoom out">−</button>
      </div>

      {/* Legend */}
      <div className="absolute bottom-3 left-3 flex flex-col gap-1 pointer-events-none z-10">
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
          className="absolute z-20 bg-white dark:bg-gray-900 rounded-xl shadow-lg border border-gray-200 dark:border-gray-700 p-3 min-w-[172px]"
          style={{ left: popup.cssX + 10, top: popup.cssY + 10 }}
          onClick={e => e.stopPropagation()}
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
              {popup.entry.trips.map(trip => (
                <li key={trip.slug}>
                  <button
                    onClick={() => { onSelectTripRef.current?.(trip); setPopup(null); }}
                    className="text-xs text-left w-full px-2 py-1.5 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-600 dark:text-gray-300 hover:text-gray-900 dark:hover:text-gray-100 transition-colors flex items-baseline gap-2"
                  >
                    <span className="text-gray-400 dark:text-gray-500 tabular-nums w-7 flex-shrink-0">{trip.year}</span>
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
