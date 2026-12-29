// Cinematic asset manifest. Each scroll section has a named slot, and the
// manifest says what fills it: a frame sequence ("frames"), a clip ("video",
// mode "scrub" or "loop"), or nothing ("none"), in which case the section draws
// its own visuals. To add footage, put the files in /public/cinematic and update
// manifest.json. No code changes are needed.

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
