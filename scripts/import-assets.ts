/**
 * Drop generated images into brand/incoming/ named by asset key (e.g. heroGhost.png,
 * lamp.png, wren.png), then run:  npm run assets:import
 * Each file is trimmed of empty transparent edges, resized to the slot's size and
 * written as WebP to the path the UI expects. The placeholder disappears on reload.
 */
import fs from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";
import { ASSETS, type AssetKey } from "../lib/assets";

const INCOMING = path.resolve("brand/incoming");
const PUBLIC = path.resolve("public");
const EXTENSIONS = [".png", ".webp", ".jpg", ".jpeg"];

async function main(): Promise<void> {
  await fs.mkdir(INCOMING, { recursive: true });
  const files = await fs.readdir(INCOMING);
  const keys = Object.keys(ASSETS) as AssetKey[];
  let done = 0;
  for (const file of files) {
    const ext = path.extname(file).toLowerCase();
    const key = path.basename(file, ext) as AssetKey;
    if (!EXTENSIONS.includes(ext)) continue;
    if (!keys.includes(key)) {
      console.warn(`  skip ${file}: no asset called "${key}". Known: ${keys.join(", ")}`);
      continue;
    }
    const spec = ASSETS[key];
    const out = path.join(PUBLIC, spec.src);
    await fs.mkdir(path.dirname(out), { recursive: true });
    await sharp(path.join(INCOMING, file))
      .trim({ threshold: 1 })
      .resize(spec.width, spec.height, { fit: "contain", background: { r: 0, g: 0, b: 0, alpha: 0 } })
      .webp({ quality: 86, alphaQuality: 90 })
      .toFile(out);
    console.log(`  ✓ ${file} → public${spec.src} (${spec.width}×${spec.height})`);
    done += 1;
  }
  const missing = [];
  for (const key of keys) {
    try {
      await fs.access(path.join(PUBLIC, ASSETS[key].src));
    } catch {
      missing.push(key);
    }
  }
  console.log(`\n  imported ${done}. still missing: ${missing.length ? missing.join(", ") : "nothing"}\n`);
}

main().catch((err: unknown) => {
  console.error("Asset import failed:", err);
  process.exit(1);
});
