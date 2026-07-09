// Static data access — all app data is precomputed JSON served from /data.
// Per-player files are cached after first fetch so switching players is instant.

const playerCache = new Map();

async function fetchJson(path) {
  const res = await fetch(path);
  if (!res.ok) throw new Error(`failed to load ${path}: ${res.status}`);
  return res.json();
}

export function loadIndex() {
  return fetchJson("/data/players_index.json");
}

export function loadLeague() {
  return fetchJson("/data/league_avg.json");
}

export function loadHeadline() {
  return fetchJson("/data/headline.json");
}

export function loadShrinkageProof() {
  return fetchJson("/data/shrinkage_proof.json");
}

export async function loadPlayer(playerId) {
  if (!playerCache.has(playerId)) {
    playerCache.set(playerId, fetchJson(`/data/players/${playerId}.json`));
  }
  return playerCache.get(playerId);
}
