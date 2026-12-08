import type { Trip } from "@/data/types";

const WORLD_COUNTRIES    = 195;
const WORLD_DESTINATIONS = 1_000;
const WORLD_CONTINENTS   = 7;
const US_STATES          = 50;

const COUNTRY_CONTINENT: Record<string, string> = {
  "United States": "North America", "Hawaii": "North America",
  "Canada": "North America",        "Mexico": "North America",
  "Costa Rica": "North America",    "Nicaragua": "North America",
  "Panama": "North America",        "Dominican Republic": "North America",
  "Puerto Rico": "North America",   "Cayman Islands": "North America",
  "Colombia": "South America",      "Peru": "South America",
  "Bulgaria": "Europe",  "Turkey": "Europe",   "Iceland": "Europe",
  "Netherlands": "Europe","Belgium": "Europe",  "United Kingdom": "Europe",
  "Spain": "Europe",     "Portugal": "Europe",  "France": "Europe",
  "Thailand": "Asia",    "Vietnam": "Asia",
  "Malaysia": "Asia",    "Indonesia": "Asia",
};

const COUNTRY_REGION: Record<string, string> = {
  // North America
  "United States": "North America", "Hawaii": "North America",
  "Canada": "North America",        "Mexico": "North America",
  // Latin America (mainland Central + South America)
  "Costa Rica": "Latin America",    "Nicaragua": "Latin America",
  "Panama": "Latin America",        "Colombia": "Latin America",
  "Peru": "Latin America",          "Brazil": "Latin America",
  "Argentina": "Latin America",     "Chile": "Latin America",
  "Venezuela": "Latin America",     "Ecuador": "Latin America",
  "Bolivia": "Latin America",       "Paraguay": "Latin America",
  "Uruguay": "Latin America",       "Guatemala": "Latin America",
  "Honduras": "Latin America",      "El Salvador": "Latin America",
  "Belize": "Latin America",
  // Caribbean
  "Dominican Republic": "Caribbean","Puerto Rico": "Caribbean",
  "Cayman Islands": "Caribbean",    "Cuba": "Caribbean",
  "Jamaica": "Caribbean",           "Haiti": "Caribbean",
  "Bahamas": "Caribbean",           "Trinidad and Tobago": "Caribbean",
  "Barbados": "Caribbean",          "Saint Lucia": "Caribbean",
  "Grenada": "Caribbean",           "Dominica": "Caribbean",
  "Antigua and Barbuda": "Caribbean","Saint Kitts and Nevis": "Caribbean",
  "Saint Vincent": "Caribbean",     "Aruba": "Caribbean",
  "Curacao": "Caribbean",           "Martinique": "Caribbean",
  "Guadeloupe": "Caribbean",        "US Virgin Islands": "Caribbean",
  "British Virgin Islands": "Caribbean","Turks and Caicos": "Caribbean",
  "Bermuda": "Caribbean",
  // Europe
  "Bulgaria": "Europe",   "Iceland": "Europe",
  "Netherlands": "Europe","Belgium": "Europe",  "United Kingdom": "Europe",
  "Spain": "Europe",      "Portugal": "Europe", "France": "Europe",
  "Germany": "Europe",    "Italy": "Europe",    "Greece": "Europe",
  // S.E.A.
  "Thailand": "S.E.A.",   "Vietnam": "S.E.A.",
  "Malaysia": "S.E.A.",   "Indonesia": "S.E.A.",
  "Singapore": "S.E.A.",  "Philippines": "S.E.A.",
  "Myanmar": "S.E.A.",    "Cambodia": "S.E.A.",
  "Laos": "S.E.A.",       "Brunei": "S.E.A.",
  // East Asia
  "China": "East Asia",       "Japan": "East Asia",
  "South Korea": "East Asia", "North Korea": "East Asia",
  "Mongolia": "East Asia",    "Taiwan": "East Asia",
  // South Asia
  "India": "South Asia",      "Nepal": "South Asia",
  "Bangladesh": "South Asia", "Sri Lanka": "South Asia",
  "Pakistan": "South Asia",   "Bhutan": "South Asia",
  "Maldives": "South Asia",   "Afghanistan": "South Asia",
  // Middle East
  "Turkey": "Middle East",  "Israel": "Middle East",
  "Jordan": "Middle East",  "Lebanon": "Middle East",
  "Saudi Arabia": "Middle East", "UAE": "Middle East",
  "Egypt": "Middle East",   "Iran": "Middle East",
  "Iraq": "Middle East",    "Syria": "Middle East",
  // Africa
  "South Africa": "Africa", "Morocco": "Africa",
  "Kenya": "Africa",        "Tanzania": "Africa",
  "Ghana": "Africa",        "Nigeria": "Africa",
};

const REGION_TOTALS: Record<string, number> = {
  "North America": 3,
  "Latin America": 17,
  "Caribbean":     23,
  "Europe":        44,
  "Middle East":   18,
  "Africa":        54,
  "S.E.A.":        11,
  "East Asia":     6,
  "South Asia":    8,
};

const REGION_COLORS: Record<string, string> = {
  "North America": "#F59E0B",
  "Latin America": "#10B981",
  "Caribbean":     "#06B6D4",
  "Europe":        "#3B82F6",
  "Middle East":   "#8B5CF6",
  "Africa":        "#EF4444",
  "S.E.A.":        "#EC4899",
  "East Asia":     "#F97316",
  "South Asia":    "#84CC16",
};

const STOP_STATE: Record<string, string> = {
  "Abingdon": "VA",    "Austin": "TX",         "Boston": "MA",
  "Chicago": "IL",     "Las Cruces": "NM",      "Los Angeles": "CA",
  "Memphis": "TN",     "Minneapolis": "MN",     "Nashville": "TN",
  "Point Loma": "CA",  "Richmond": "VA",        "San Diego": "CA",
  "San Francisco": "CA", "Texarkana": "TX",     "Texas Panhandle": "TX",
  "Tucson": "AZ",      "Waco": "TX",            "Yosemite": "CA",
  "Honolulu": "HI",    "Oahu": "HI",            "Maui": "HI",
};

function getStats(trips: Trip[]) {
  const countries    = new Set<string>();
  const destinations = new Set<string>();
  const continents   = new Set<string>();
  const usStates     = new Set<string>();
  const regionVisited: Record<string, Set<string>> = {};
  for (const r of Object.keys(REGION_TOTALS)) regionVisited[r] = new Set();

  for (const trip of trips) {
    for (const stop of trip.stops) {
      countries.add(stop.country);
      destinations.add(stop.name);

      const continent = COUNTRY_CONTINENT[stop.country];
      if (continent) continents.add(continent);

      const region = COUNTRY_REGION[stop.country];
      if (region && regionVisited[region]) regionVisited[region].add(stop.country);

      if (stop.country === "United States" || stop.country === "Hawaii") {
        const state = STOP_STATE[stop.name];
        if (state) usStates.add(state);
      }
    }
  }

  const regionCounts: Record<string, number> = {};
  for (const [r, s] of Object.entries(regionVisited)) regionCounts[r] = s.size;

  return { countries: countries.size, destinations: destinations.size, continents: continents.size, usStates: usStates.size, regionCounts };
}

function DonutChart({ value, total, label, color, size = 130 }: {
  value: number; total: number; label: string; color: string; size?: number;
}) {
  const cx = size / 2;
  const cy = size / 2;
  const outerR = size * 0.385;
  const innerR = size * 0.26;
  const pct = Math.min(value / total, 1);
  const startAngle = -Math.PI / 2;
  const sweepAngle = pct * 2 * Math.PI;
  const endAngle   = startAngle + sweepAngle;

  const bgPath = [
    `M ${cx} ${cy - outerR}`,
    `A ${outerR} ${outerR} 0 1 1 ${cx - 0.001} ${cy - outerR}`,
    `L ${cx - 0.001} ${cy - innerR}`,
    `A ${innerR} ${innerR} 0 1 0 ${cx} ${cy - innerR}`,
    `Z`,
  ].join(" ");

  let arcPath = "";
  if (pct >= 0.9999) {
    arcPath = bgPath;
  } else if (pct > 0) {
    const osx = cx + outerR * Math.cos(startAngle);
    const osy = cy + outerR * Math.sin(startAngle);
    const oex = cx + outerR * Math.cos(endAngle);
    const oey = cy + outerR * Math.sin(endAngle);
    const iex = cx + innerR * Math.cos(endAngle);
    const iey = cy + innerR * Math.sin(endAngle);
    const isx = cx + innerR * Math.cos(startAngle);
    const isy = cy + innerR * Math.sin(startAngle);
    const large = sweepAngle > Math.PI ? 1 : 0;
    arcPath = [
      `M ${osx.toFixed(2)} ${osy.toFixed(2)}`,
      `A ${outerR} ${outerR} 0 ${large} 1 ${oex.toFixed(2)} ${oey.toFixed(2)}`,
      `L ${iex.toFixed(2)} ${iey.toFixed(2)}`,
      `A ${innerR} ${innerR} 0 ${large} 0 ${isx.toFixed(2)} ${isy.toFixed(2)}`,
      `Z`,
    ].join(" ");
  }

  const pctStr   = pct === 0 ? "0%" : pct < 0.001 ? "<0.1%" : `${(pct * 100).toFixed(1)}%`;
  const fontSize = size * 0.125;
  const subSize  = size * 0.065;

  return (
    <div className="flex flex-col items-center gap-1.5">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`${label}: ${pctStr}`}>
        <path d={bgPath} className="fill-gray-200 dark:fill-gray-700" />
        {arcPath && <path d={arcPath} fill={color} />}
        <text x={cx} y={cy - 2} textAnchor="middle" fontSize={fontSize} fontWeight="700" className="fill-gray-800 dark:fill-gray-100">
          {pctStr}
        </text>
        <text x={cx} y={cy + fontSize * 0.85} textAnchor="middle" fontSize={subSize} className="fill-gray-400 dark:fill-gray-500">
          {value} of {total}
        </text>
      </svg>
      <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-500 dark:text-gray-400 text-center leading-tight">
        {label}
      </span>
    </div>
  );
}

export default function TravelStats({ trips }: { trips: Trip[] }) {
  const { countries, destinations, continents, usStates, regionCounts } = getStats(trips);

  return (
    <div className="pt-1 space-y-6">
      <h2 className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 text-center">
        World Explored
      </h2>

      <div className="grid grid-cols-4 gap-2">
        <DonutChart value={countries}    total={WORLD_COUNTRIES}    label="Countries"    color="#10B981" size={100} />
        <DonutChart value={continents}   total={WORLD_CONTINENTS}   label="Continents"   color="#3B82F6" size={100} />
        <DonutChart value={usStates}     total={US_STATES}          label="US States"    color="#F59E0B" size={100} />
        <DonutChart value={destinations} total={WORLD_DESTINATIONS} label="Destinations" color="#8B5CF6" size={100} />
      </div>

      <div className="border-t border-gray-100 dark:border-gray-800" />

      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-gray-400 dark:text-gray-500 text-center mb-4">
          By Region
        </p>
        <div className="grid grid-cols-3 gap-2">
          {Object.entries(REGION_TOTALS).map(([region, total]) => (
            <DonutChart
              key={region}
              value={regionCounts[region] ?? 0}
              total={total}
              label={region}
              color={REGION_COLORS[region]}
              size={100}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
