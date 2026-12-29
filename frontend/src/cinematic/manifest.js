// Cinematic asset manifest. Each act of the film owns a named slot; the
// manifest says what backs it — a generated frame sequence ("frames"), a
// generated clip ("video", mode "scrub" or "loop"), or nothing ("none"),
// in which case the act renders its procedural fallback. Dropping generated
// Seedance assets into /public/cinematic and updating manifest.json upgrades
// the film with zero code changes.

const DEFAULT_MANIFEST = {
  heroImage: "/cinematic/hero.webp",
  slots: {
    hero_orbit: { type: "none" },
    veins: { type: "none" },
    pressure_space: { type: "none" },
    fingerprint: { type: "none" },
    comparison: { type: "none" },
    methodology: { type: "none" },
  },
};

let cached = null;

export async function loadManifest() {
  if (cached) return cached;
  try {
    const res = await fetch("/cinematic/manifest.json");
    if (!res.ok) throw new Error("no manifest");
    const data = await res.json();
    cached = {
      ...DEFAULT_MANIFEST,
      ...data,
      slots: { ...DEFAULT_MANIFEST.slots, ...(data.slots || {}) },
    };
  } catch {
    cached = DEFAULT_MANIFEST;
  }
  return cached;
}
