# Haunt brand assets

Source artwork: [`source/haunt-poster.webp`](source/haunt-poster.webp) (1024×1024).
Everything in `public/` is generated from it or hand-drawn to match it.

## Palette

| Token | Hex | Use |
|---|---|---|
| `--haunt-blue` | `#083FBD` | Primary background, wordmark on light |
| `--haunt-cream` | `#ECEBE6` | Wordmark on blue, ghost body, body text on blue |
| `--haunt-orange` | `#F75713` | The dot. Live / accent / call to action |
| `--haunt-sand` | `#D2C7AB` | Floor band, secondary surface |
| `--haunt-navy` | `#10236B` | Ghost eyes, deep ink on cream |
| `--haunt-ink` | `#1B1B1F` | Outlines, monospace text on sand |

## Files

| File | What it is |
|---|---|
| `public/assets/brand/haunt-wordmark.svg` | "HAUNT." blue letters, orange dot, for light backgrounds |
| `public/assets/brand/haunt-wordmark-light.svg` | Cream letters, orange dot, for blue/dark backgrounds |
| `public/assets/brand/haunt-wordmark-mono.svg` | Single colour via `currentColor` |
| `public/assets/brand/haunt-wordmark*.png` | 1764px wide raster versions |
| `public/assets/brand/haunt-mark.svg` | Ghost mascot mark (transparent background) |
| `public/assets/brand/haunt-icon.svg` | App icon: ghost on rounded blue tile |
| `public/assets/brand/haunt-icon-maskable.svg` | Full-bleed icon with safe-zone padding |
| `public/assets/brand/haunt-favicon.svg` | Simplified ghost for 16–48px |
| `public/assets/brand/haunt-poster.svg` | Full poster, colour-traced vector (~700 KB) |
| `public/assets/brand/haunt-poster.webp` | Original poster raster |
| `public/favicon.ico` | 16, 32, 48px |
| `public/icon.svg` | SVG favicon for modern browsers |
| `public/apple-touch-icon.png` | 180px, full bleed (iOS rounds it) |
| `public/icon-192.png`, `icon-512.png`, `icon-maskable-512.png` | PWA icons |
| `public/og.png` | 1200×630 social card |
| `public/site.webmanifest` | Web app manifest |

## Regenerating

```bash
npm install
npm run brand:trace    # re-trace the wordmark SVGs from the poster (needs: pip install pillow numpy potracer)
npm run brand:assets   # rebuild favicon.ico, PNG icons, og.png and the manifest
```

The ghost mark and icon SVGs are hand-drawn; edit them directly, then run `brand:assets`.

## Head tags (Next.js App Router)

```ts
export const metadata: Metadata = {
  icons: {
    icon: [{ url: "/favicon.ico", sizes: "any" }, { url: "/icon.svg", type: "image/svg+xml" }],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  openGraph: { images: [{ url: "/og.png", width: 1200, height: 630 }] },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};
export const viewport: Viewport = { themeColor: "#083FBD" };
```
