// Generates raster brand assets (favicon.ico, PNG icons, OG image, manifest)
// from the SVG sources in public/assets/brand and the source poster.
// Usage: npm run brand:assets
import { mkdir, readFile, writeFile, copyFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const ROOT = path.resolve(import.meta.dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const BRAND = path.join(PUBLIC, "assets", "brand");
const POSTER = path.join(ROOT, "brand", "source", "haunt-poster.webp");

const COLORS = {
  blue: "#083FBD",
  cream: "#ECEBE6",
  orange: "#F75713",
  sand: "#D2C7AB",
};

const ICO_SIZES = [16, 32, 48];
const OG = { width: 1200, height: 630 };

const readSvg = (name) => readFile(path.join(BRAND, name));

async function renderPng(svg, size, outPath) {
  const buf = await sharp(svg, { density: 1200 })
    .resize(size, size)
    .png({ compressionLevel: 9 })
    .toBuffer();
  if (outPath) await writeFile(outPath, buf);
  return buf;
}

// ICO container with embedded PNG images (supported by all current browsers).
function packIco(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0);
  header.writeUInt16LE(1, 2);
  header.writeUInt16LE(images.length, 4);

  let offset = 6 + images.length * 16;
  const entries = images.map(({ size, data }) => {
    const entry = Buffer.alloc(16);
    entry.writeUInt8(size >= 256 ? 0 : size, 0);
    entry.writeUInt8(size >= 256 ? 0 : size, 1);
    entry.writeUInt8(0, 2); // palette
    entry.writeUInt8(0, 3); // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(data.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += data.length;
    return entry;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

async function buildFavicons() {
  const favicon = await readSvg("haunt-favicon.svg");
  const images = await Promise.all(
    ICO_SIZES.map(async (size) => ({ size, data: await renderPng(favicon, size) })),
  );
  await writeFile(path.join(PUBLIC, "favicon.ico"), packIco(images));
  await copyFile(path.join(BRAND, "haunt-favicon.svg"), path.join(PUBLIC, "icon.svg"));
}

async function buildAppIcons() {
  const icon = await readSvg("haunt-icon.svg");
  // iOS applies its own corner mask; transparent corners would turn black.
  const fullBleed = Buffer.from(icon.toString().replace('rx="14"', 'rx="0"'));
  const maskable = await readSvg("haunt-icon-maskable.svg");
  const mark = await readSvg("haunt-mark.svg");

  await Promise.all([
    renderPng(fullBleed, 180, path.join(PUBLIC, "apple-touch-icon.png")),
    renderPng(icon, 192, path.join(PUBLIC, "icon-192.png")),
    renderPng(icon, 512, path.join(PUBLIC, "icon-512.png")),
    renderPng(maskable, 512, path.join(PUBLIC, "icon-maskable-512.png")),
    renderPng(mark, 512, path.join(BRAND, "haunt-mark-512.png")),
  ]);
}

async function buildWordmarkPngs() {
  for (const name of ["haunt-wordmark", "haunt-wordmark-light"]) {
    const svg = await readSvg(`${name}.svg`);
    await sharp(svg, { density: 300 })
      .resize({ width: 1764 })
      .png({ compressionLevel: 9 })
      .toFile(path.join(BRAND, `${name}.png`));
  }
}

async function buildOgImage() {
  const { width, height } = OG;
  // Ghost scene cropped from the poster; its floor line lands on our sand band.
  const crop = { left: 270, top: 290, width: 540, height: 615 };
  const sceneHeight = 600;
  const scale = sceneHeight / crop.height;
  const sceneWidth = Math.round(crop.width * scale);
  const sceneLeft = width - sceneWidth - 20;
  const sceneTop = height - sceneHeight;
  const floorY = Math.round(sceneTop + (865 - crop.top) * scale);

  const scene = await sharp(POSTER).extract(crop).resize(sceneWidth, sceneHeight).png().toBuffer();
  const sceneUri = `data:image/png;base64,${scene.toString("base64")}`;

  const wordmark = (await readSvg("haunt-wordmark-light.svg")).toString();
  const inner = wordmark.replace(/^<svg[^>]*>/, "").replace(/<\/svg>\s*$/, "");

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="fadeX" x1="0" x2="1" y1="0" y2="0">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".18" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <linearGradient id="fadeY" x1="0" x2="0" y1="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity="0"/>
      <stop offset=".12" stop-color="#fff" stop-opacity="1"/>
    </linearGradient>
    <mask id="fade">
      <rect x="${sceneLeft}" y="${sceneTop}" width="${sceneWidth}" height="${sceneHeight}" fill="url(#fadeX)"/>
    </mask>
    <mask id="fadeTop">
      <rect x="${sceneLeft}" y="${sceneTop}" width="${sceneWidth}" height="${sceneHeight}" fill="url(#fadeY)"/>
    </mask>
  </defs>
  <rect width="${width}" height="${height}" fill="${COLORS.blue}"/>
  <rect y="${floorY}" width="${width}" height="${height - floorY}" fill="${COLORS.sand}"/>
  <g mask="url(#fadeTop)"><g mask="url(#fade)">
    <image x="${sceneLeft}" y="${sceneTop}" width="${sceneWidth}" height="${sceneHeight}" xlink:href="${sceneUri}"/>
  </g></g>
  <svg x="64" y="150" width="600" height="134" viewBox="10 8 882 196">${inner}</svg>
  <g font-family="Consolas, 'Courier New', monospace" font-size="30" fill="${COLORS.cream}">
    <text x="70" y="350"><tspan fill="${COLORS.orange}">&gt;</tspan> watch ai navigate browsers</text>
    <text x="70" y="394">  or just <tspan fill="${COLORS.orange}">watch live.</tspan></text>
  </g>
</svg>`;

  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(path.join(PUBLIC, "og.png"));
}

async function buildManifest() {
  const manifest = {
    name: "Haunt",
    short_name: "Haunt",
    description: "Send a swarm of ghost users into your app before real ones arrive.",
    start_url: "/",
    display: "standalone",
    background_color: COLORS.blue,
    theme_color: COLORS.blue,
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
    ],
  };
  await writeFile(path.join(PUBLIC, "site.webmanifest"), `${JSON.stringify(manifest, null, 2)}\n`);
}

async function main() {
  await mkdir(BRAND, { recursive: true });
  await copyFile(POSTER, path.join(BRAND, "haunt-poster.webp"));
  await Promise.all([buildFavicons(), buildAppIcons(), buildWordmarkPngs(), buildOgImage(), buildManifest()]);
  console.log("Brand assets written to public/");
}

main().catch((err) => {
  console.error("Failed to generate brand assets:", err);
  process.exit(1);
});
