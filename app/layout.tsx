import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Cutive_Mono, Instrument_Serif } from "next/font/google";
import type { ReactNode } from "react";
import "lenis/dist/lenis.css";
import "./globals.css";

const display = Bricolage_Grotesque({ variable: "--font-bricolage", subsets: ["latin"], axes: ["opsz", "wdth"], display: "swap" });
const serif = Instrument_Serif({ variable: "--font-instrument", subsets: ["latin"], weight: "400", style: ["normal", "italic"], display: "swap" });
const mono = Cutive_Mono({ variable: "--font-cutive", subsets: ["latin"], weight: "400", display: "swap" });

const siteUrl = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: "Haunt — ghost users for your app", template: "%s · Haunt" },
  description: "Send a swarm of ghost users into your app before real ones arrive. Watch them live, then get a friction report with screenshots and fixes.",
  icons: {
    icon: [
      { url: "/favicon.ico", sizes: "any" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  openGraph: {
    title: "Haunt",
    description: "Watch AI ghosts walk through your app. Or just watch live.",
    images: [{ url: "/og.png", width: 1200, height: 630, alt: "Haunt: a ghost in striped pyjamas inspecting a glowing browser window" }],
    type: "website",
  },
  twitter: { card: "summary_large_image", images: ["/og.png"] },
};

export const viewport: Viewport = { themeColor: "#201e1f", colorScheme: "dark" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${display.variable} ${serif.variable} ${mono.variable}`}>
      <body>{children}</body>
    </html>
  );
}
