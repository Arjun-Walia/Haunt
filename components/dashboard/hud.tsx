"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { authClient } from "@/lib/auth-client";

type Props = { user: { name: string; email: string; image: string | null } };

const NAV = [
  { href: "/dashboard", label: "runs", match: (p: string) => p === "/dashboard" || p.startsWith("/dashboard/runs") },
  { href: "/dashboard/new", label: "new run", match: (p: string) => p === "/dashboard/new" },
  { href: "/dashboard/settings", label: "settings", match: (p: string) => p.startsWith("/dashboard/settings") },
];

function crumbFor(pathname: string): string {
  if (pathname.endsWith("/report")) return "## report";
  if (pathname.startsWith("/dashboard/runs/")) return "## live";
  if (pathname === "/dashboard/new") return "## new run";
  if (pathname.startsWith("/dashboard/settings")) return "## settings";
  return "## runs";
}

const EASE = [0.16, 1, 0.3, 1] as const;

/** Same HUD as the landing film: ghost button, file pill with the red dot, crumb, pills on the right. */
export function DashboardHud({ user }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMenuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);
  const crumb = crumbFor(pathname);

  useEffect(() => {
    if (!isMenuOpen) return;
    const close = (e: MouseEvent | KeyboardEvent) => {
      if (e instanceof KeyboardEvent ? e.key === "Escape" : !menuRef.current?.contains(e.target as Node)) setMenuOpen(false);
    };
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", close);
    };
  }, [isMenuOpen]);

  async function handleSignOut() {
    await authClient.signOut();
    router.replace("/sign-in");
    router.refresh();
  }

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 bg-gradient-to-b from-ink via-ink/80 to-transparent px-[var(--pad)] pb-6 pt-4">
      <div className="flex items-center gap-2">
        <Link href="/" aria-label="Haunt home" className="block h-14 w-14 transition-transform duration-700 [transition-timing-function:var(--ease-out-expo)] hover:-rotate-[8deg] hover:scale-105">
          <Image src="/assets/brand/haunt-mark.svg" alt="" width={56} height={56} className="h-full w-full" priority />
        </Link>
        <Link href="/dashboard" className="pill">
          haunt.log <i className="dot" aria-hidden />
        </Link>
        <AnimatePresence mode="wait">
          <motion.span key={crumb} initial={{ opacity: 0, y: -6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 6 }} transition={{ duration: 0.45, ease: EASE }} className="pill hidden md:inline-flex">
            <span className="opacity-50">##</span>
            {crumb.replace(/^#+\s*/, "")}
          </motion.span>
        </AnimatePresence>
      </div>

      <div className="flex items-center gap-1">
        <nav aria-label="Dashboard" className="hidden items-center gap-1 md:flex">
          {NAV.map((item) => {
            const isActive = item.match(pathname);
            return (
              <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined} className={`pill ${isActive ? "pill-pink" : ""}`}>
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div ref={menuRef} className="relative ml-1">
          <button type="button" onClick={() => setMenuOpen((v) => !v)} aria-expanded={isMenuOpen} aria-haspopup="menu" className="pill pill-paper pr-1.5">
            <span className="hidden max-w-[9rem] truncate lg:inline">{user.name || user.email}</span>
            <span className="grid h-[30px] w-[30px] place-items-center overflow-hidden rounded-full bg-lilac text-[13px] font-extrabold text-ink">
              {user.image ? (
                // OAuth avatars come from whichever host the provider uses, so they skip Next's image optimiser.
                // eslint-disable-next-line @next/next/no-img-element
                <img src={user.image} alt="" className="h-full w-full object-cover" />
              ) : (
                (user.name || user.email).slice(0, 1).toUpperCase()
              )}
            </span>
          </button>
          <AnimatePresence>
            {isMenuOpen && (
              <motion.div role="menu" initial={{ opacity: 0, y: -6, rotate: -1 }} animate={{ opacity: 1, y: 0, rotate: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35, ease: EASE }} className="polaroid absolute right-0 mt-2 w-64 origin-top-right !p-2">
                <p className="px-3 pb-2 pt-1 font-mono text-[12px] opacity-60">{user.email}</p>
                {/* Phones: the inline nav is hidden, so it lives here. */}
                {NAV.map((item) => {
                  const isActive = item.match(pathname);
                  return (
                    <Link key={item.href} role="menuitem" href={item.href} onClick={() => setMenuOpen(false)} aria-current={isActive ? "page" : undefined} className={`block rounded-md px-3 py-2 text-[15px] font-bold hover:bg-pink md:hidden ${isActive ? "bg-pink" : ""}`}>
                      {item.label}
                    </Link>
                  );
                })}
                <Link role="menuitem" href="/dashboard/settings" onClick={() => setMenuOpen(false)} className="hidden rounded-md px-3 py-2 text-[15px] font-bold hover:bg-pink md:block">
                  settings &amp; keys
                </Link>
                <Link role="menuitem" href="/playground" target="_blank" rel="noopener noreferrer" className="block rounded-md px-3 py-2 text-[15px] font-bold hover:bg-pink">
                  the demo target ↗
                </Link>
                <button role="menuitem" type="button" onClick={handleSignOut} className="block w-full rounded-md px-3 py-2 text-left text-[15px] font-bold text-tomato hover:bg-pink">
                  sign out
                </button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </header>
  );
}
