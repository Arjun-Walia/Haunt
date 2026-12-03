import "server-only";
import fs from "node:fs";
import path from "node:path";
import { ASSETS, type AssetAvailability, type AssetKey } from "./assets";

/** Which illustrations have been dropped into public/ yet. Checked per request in dev. */
export function assetAvailability(): AssetAvailability {
  const entries = (Object.keys(ASSETS) as AssetKey[]).map((key) => [
    key,
    fs.existsSync(path.join(process.cwd(), "public", ASSETS[key].src)),
  ]);
  return Object.fromEntries(entries) as AssetAvailability;
}
