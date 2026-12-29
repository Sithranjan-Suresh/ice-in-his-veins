// Copies the pipeline's /data output into public/data so Vite serves it as
// static assets. Runs automatically before dev and build.
import { cpSync, rmSync, existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const here = dirname(fileURLToPath(import.meta.url));
const src = join(here, "..", "..", "data");
const dest = join(here, "..", "public", "data");

if (!existsSync(src)) {
  console.error(`copy-data: source not found: ${src}. Run the pipeline first.`);
  process.exit(1);
}
rmSync(dest, { recursive: true, force: true });
cpSync(src, dest, { recursive: true });
console.log(`copy-data: ${src} -> ${dest}`);
