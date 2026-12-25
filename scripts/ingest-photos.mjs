/**
 * Photo ingestion script — matches iPhone exports to trips and uploads to Sanity.
 *
 * Usage:
 *   node scripts/ingest-photos.mjs <photo-dir> [options]
 *
 * Options:
 *   --dry-run      Print matches without uploading anything
 *   --ai-filter    Use Claude claude-haiku-4-5-20251001 to keep only landscape/nature shots
 *   --radius <km>  GPS match radius in km (default: 75)
 *   --year <yyyy>  Only process photos taken in this year
 *
 * Requirements:
 *   NEXT_PUBLIC_SANITY_PROJECT_ID and NEXT_PUBLIC_SANITY_DATASET in .env.local
 *   SANITY_API_READ_TOKEN in .env.local  (needs Editor role for uploads)
 *   ANTHROPIC_API_KEY in .env.local      (only if --ai-filter)
 *
 * iPhone export tip:
 *   Mac Photos → select photos → File → Export → Export Unmodified Original
 *   HEIC files are auto-converted to JPEG via macOS sips before uploading.
 */

import fs from "fs";
import path from "path";
import { execSync } from "child_process";
import { createRequire } from "module";
import { fileURLToPath } from "url";
import { createClient } from "@sanity/client";
import dotenv from "dotenv";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env.local") });

// ── Dynamic import of exifr (CJS compat) ────────────────────────────────────
const require = createRequire(import.meta.url);
let exifr;
try { exifr = (await import("exifr")).default; }
catch { console.error("Run: npm install exifr"); process.exit(1); }

// ── Args ─────────────────────────────────────────────────────────────────────
const args    = process.argv.slice(2);
const photoDir = args.find(a => !a.startsWith("--"));
const dryRun   = args.includes("--dry-run");
const aiFilter = args.includes("--ai-filter");
const radiusKm = (() => {
  const i = args.indexOf("--radius");
  return i !== -1 ? parseFloat(args[i + 1]) : 75;
})();
const yearFilter = (() => {
  const i = args.indexOf("--year");
  return i !== -1 ? parseInt(args[i + 1]) : null;
})();

if (!photoDir) {
  console.error("Usage: node scripts/ingest-photos.mjs <photo-dir> [--dry-run] [--ai-filter] [--radius 75] [--year 2026]");
  process.exit(1);
}

// ── Sanity client ─────────────────────────────────────────────────────────────
const sanity = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID,
  dataset:   process.env.NEXT_PUBLIC_SANITY_DATASET ?? "production",
  apiVersion: "2024-01-01",
  token:     process.env.SANITY_API_READ_TOKEN,
  useCdn:    false,
});

// ── Anthropic (optional) ──────────────────────────────────────────────────────
let anthropic = null;
if (aiFilter) {
  if (!process.env.ANTHROPIC_API_KEY) {
    console.error("--ai-filter requires ANTHROPIC_API_KEY in .env.local");
    process.exit(1);
  }
  const { default: Anthropic } = await import("@anthropic-ai/sdk");
  anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
}

// ── Trip data (read from built data files) ────────────────────────────────────
// Load trip stops by parsing the data directory — avoids needing tsx/tsc.
const dataDir = path.join(__dirname, "../data");
const trips = [];

for (const file of fs.readdirSync(dataDir).filter(f => f.endsWith(".ts") && f !== "index.ts" && f !== "types.ts" && f !== "_template.ts")) {
  const src = fs.readFileSync(path.join(dataDir, file), "utf8");

  // Extract year
  const yearMatch = src.match(/year:\s*(\d{4})/);
  if (!yearMatch) continue;
  const year = parseInt(yearMatch[1]);

  // Extract slug
  const slugMatch = src.match(/slug:\s*["']([^"']+)["']/);
  if (!slugMatch) continue;
  const slug = slugMatch[1];

  // Extract stop coords
  const stopCoords = [];
  const stopRe = /coords:\s*\[([^\]]+)\]/g;
  let m;
  while ((m = stopRe.exec(src)) !== null) {
    const nums = m[1].split(",").map(n => parseFloat(n.trim()));
    if (nums.length === 2 && !isNaN(nums[0]) && !isNaN(nums[1])) {
      stopCoords.push({ lon: nums[0], lat: nums[1] });
    }
  }

  if (stopCoords.length) trips.push({ slug, year, stops: stopCoords });
}

console.log(`Loaded ${trips.length} trips.\n`);

// ── Helpers ───────────────────────────────────────────────────────────────────
function haversineKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = Math.sin(dLat / 2) ** 2
    + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.asin(Math.sqrt(a));
}

function nearestStopKm(lat, lon, trip) {
  return Math.min(...trip.stops.map(s => haversineKm(lat, lon, s.lat, s.lon)));
}

function matchTrips(lat, lon, photoYear) {
  const nearby = trips
    .map(t => ({ trip: t, km: nearestStopKm(lat, lon, t) }))
    .filter(({ km }) => km <= radiusKm)
    .sort((a, b) => a.km - b.km);

  if (!nearby.length) return null;

  // Exact year match among nearby candidates
  const sameYear = nearby.filter(({ trip }) => trip.year === photoYear);
  if (sameYear.length === 1) return sameYear[0];
  if (sameYear.length > 1)   return sameYear[0]; // closest among same-year

  // No year match — only return if there's exactly one GPS candidate (unambiguous)
  if (nearby.length === 1) return nearby[0];

  return null; // ambiguous — multiple trips, no year match
}

/** Convert HEIC → JPEG via macOS sips. Returns temp path (caller must clean up). */
function heicToJpeg(src) {
  const tmp = `/tmp/ct-thumb-${Date.now()}-${Math.random().toString(36).slice(2)}.jpg`;
  execSync(`sips -s format jpeg -z 1024 1024 "${src}" --out "${tmp}" 2>/dev/null`);
  return tmp;
}

/** Ask Claude claude-haiku-4-5-20251001 whether the photo is landscape/nature with no people. */
async function isLandscape(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  let jpgPath = filePath;
  let tempCreated = false;

  if (ext === ".heic") {
    jpgPath = heicToJpeg(filePath);
    tempCreated = true;
  }

  try {
    const data = fs.readFileSync(jpgPath).toString("base64");
    const resp = await anthropic.messages.create({
      model: "claude-haiku-4-5-20251001",
      max_tokens: 5,
      messages: [{
        role: "user",
        content: [
          { type: "image", source: { type: "base64", media_type: "image/jpeg", data } },
          { type: "text", text: "Reply YES or NO only. Is this photo primarily a landscape, nature scene, travel scenery, or architecture — with no people as the main subject?" },
        ],
      }],
    });
    return resp.content[0].text.trim().toUpperCase().startsWith("Y");
  } finally {
    if (tempCreated) try { fs.unlinkSync(jpgPath); } catch {}
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────
const exts = new Set([".jpg", ".jpeg", ".heic"]);
const files = fs.readdirSync(photoDir)
  .filter(f => exts.has(path.extname(f).toLowerCase()))
  .map(f => path.join(photoDir, f));

console.log(`Found ${files.length} photos in ${photoDir}\n`);

const results = { matched: [], noGps: [], noMatch: [], aiFiltered: [], ambiguous: [] };

for (let i = 0; i < files.length; i++) {
  const file = files[i];
  const name = path.basename(file);
  process.stdout.write(`\r[${i + 1}/${files.length}] ${name.padEnd(40)}`);

  let exif;
  try {
    exif = await exifr.parse(file, {
      pick: ["latitude", "longitude", "DateTimeOriginal", "Make"],
    });
  } catch { exif = null; }

  // Must have GPS
  if (!exif?.latitude || !exif?.longitude) {
    results.noGps.push(name);
    continue;
  }

  // Must have a camera Make (screens have none)
  if (!exif.Make) {
    results.noGps.push(name + " (no camera make — likely screenshot)");
    continue;
  }

  const { latitude: lat, longitude: lon } = exif;
  const photoYear = exif.DateTimeOriginal ? new Date(exif.DateTimeOriginal).getFullYear() : null;

  // Year filter
  if (yearFilter && photoYear !== yearFilter) {
    results.noGps.push(name + ` (year ${photoYear ?? "unknown"} ≠ ${yearFilter})`);
    continue;
  }

  // AI landscape filter
  if (aiFilter) {
    let landscape = false;
    try { landscape = await isLandscape(file); } catch {}
    if (!landscape) { results.aiFiltered.push(name); continue; }
  }

  // Match to trip
  const match = matchTrips(lat, lon, photoYear);
  if (!match) {
    // Check if it matched GPS but was year-ambiguous
    const anyNearby = trips.some(t => nearestStopKm(lat, lon, t) <= radiusKm);
    if (anyNearby) results.ambiguous.push({ name, lat, lon, photoYear });
    else results.noMatch.push(name);
    continue;
  }

  results.matched.push({ file, name, slug: match.trip.slug, km: match.km, year: match.trip.year });
}

process.stdout.write("\n\n");

// ── Report ────────────────────────────────────────────────────────────────────
console.log("── MATCHED ─────────────────────────────────────────────────────");
if (results.matched.length === 0) {
  console.log("  (none)");
} else {
  for (const r of results.matched) {
    console.log(`  ${r.slug.padEnd(35)} ${r.name}  (${r.km.toFixed(0)}km)`);
  }
}

if (results.ambiguous.length) {
  console.log("\n── AMBIGUOUS (GPS matches but year doesn't narrow it down) ─────");
  for (const r of results.ambiguous) {
    console.log(`  ${r.name}  lat=${r.lat.toFixed(3)} lon=${r.lon.toFixed(3)} year=${r.photoYear ?? "unknown"}`);
  }
}

if (results.aiFiltered.length) {
  console.log(`\n── AI FILTERED (not landscape/nature): ${results.aiFiltered.length}`);
}

console.log(`\n── SUMMARY ─────────────────────────────────────────────────────`);
console.log(`  Matched:       ${results.matched.length}`);
console.log(`  Skipped:       ${results.noGps.length}  (no GPS, screenshot, or wrong year)`);
console.log(`  Ambiguous:     ${results.ambiguous.length}`);
console.log(`  No trip match: ${results.noMatch.length}`);
if (aiFilter) console.log(`  AI filtered:   ${results.aiFiltered.length}`);

if (dryRun || results.matched.length === 0) {
  if (dryRun) console.log("\n[dry-run] No files uploaded.");
  process.exit(0);
}

// ── Upload ────────────────────────────────────────────────────────────────────
console.log(`\nUploading ${results.matched.length} photos to Sanity…\n`);

let uploaded = 0, failed = 0;

for (const r of results.matched) {
  const ext   = path.extname(r.file).toLowerCase();
  let uploadPath = r.file;
  let tempCreated = false;

  // Convert HEIC → JPEG for browser compatibility
  if (ext === ".heic") {
    uploadPath = `/tmp/ct-upload-${Date.now()}.jpg`;
    execSync(`sips -s format jpeg "${r.file}" --out "${uploadPath}" 2>/dev/null`);
    tempCreated = true;
  }

  try {
    const asset = await sanity.assets.upload("image", fs.createReadStream(uploadPath), {
      filename: r.name.replace(/\.heic$/i, ".jpg"),
    });

    await sanity.create({
      _type: "tripPhoto",
      tripSlug: r.slug,
      photo: { _type: "image", asset: { _type: "reference", _ref: asset._id } },
      caption: null,
      order: null,
    });

    uploaded++;
    process.stdout.write(`\r  Uploaded ${uploaded}/${results.matched.length}`);
  } catch (err) {
    failed++;
    console.error(`\n  Failed: ${r.name} — ${err.message}`);
  } finally {
    if (tempCreated) try { fs.unlinkSync(uploadPath); } catch {}
  }
}

console.log(`\n\nDone. ${uploaded} uploaded, ${failed} failed.`);
if (failed > 0) console.log("Tip: ensure your SANITY_API_READ_TOKEN has Editor role in Sanity settings.");
