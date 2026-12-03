"use client";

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
  if (pathname.endsWith("/report")) return "report.md";
  if (pathname.startsWith("/dashboard/runs/")) return "live.log";
  if (pathname === "/dashboard/new") return "new-run.md";
  if (pathname.startsWith("/dashboard/settings")) return "settings.env";
  return "runs.log";
}

/** Fixed heads-up display: ghost button, file pill, nav pills, account pill. */
export function DashboardHud({ user }: Props) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMenuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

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

  const initial = (user.name || user.email).slice(0, 1).toUpperCase();

  return (
    <header className="fixed inset-x-0 top-0 z-50 flex items-center justify-between gap-3 px-4 py-4 md:px-8">
      <div className="flex items-center gap-2">
        <Link href="/" aria-label="Haunt home" className="group grid h-12 w-12 place-items-center rounded-2xl transition-transform duration-500 [transition-timing-function:var(--ease-spring)] hover:-rotate-6 hover:scale-110">
          <img src="/assets/brand/haunt-mark.svg" alt="" width={44} height={44} className="drop-shadow-[0_6px_14px_rgba(0,0,0,0.5)]" />
        </Link>
        <span className="pill pill-ghost hidden font-mono text-[0.8rem] font-medium sm:inline-flex">
          haunt.log <i className="live-dot" aria-hidden />
        </span>
        <AnimatePresence mode="wait">
          <motion.span
            key={crumbFor(pathname)}
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 8 }}
            transition={{ duration: 0.3 }}
            className="hidden font-mono text-xs text-mist md:inline"
          >
            / {crumbFor(pathname)}
          </motion.span>
        </AnimatePresence>
      </div>

      <nav aria-label="Dashboard" className="flex items-center gap-1.5 rounded-full md:absolute md:left-1/2 md:-translate-x-1/2 bg-dusk/80 p-1.5 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.8)] ring-1 ring-line backdrop-blur-md">
        {NAV.map((item) => {
          const isActive = item.match(pathname);
          return (
            <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined} className="relative rounded-full px-4 py-2 text-sm font-semibold">
              {isActive && <motion.span layoutId="hud-active" className="absolute inset-0 rounded-full bg-cream" transition={{ type: "spring", stiffness: 420, damping: 34 }} />}
              <span className={`relative ${isActive ? "text-ink" : "text-cream/80 hover:text-cream"}`}>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div ref={menuRef} className="relative">
        <button
          type="button"
          onClick={() => setMenuOpen((v) => !v)}
          aria-expanded={isMenuOpen}
          aria-haspopup="menu"
          className="pill pill-cream pr-1.5"
        >
          <span className="hidden max-w-[10rem] truncate sm:inline">{user.name || user.email}</span>
          <span className="grid h-7 w-7 place-items-center overflow-hidden rounded-full bg-wall text-xs font-black text-cream">
            {user.image ? <img src={user.image} alt="" className="h-full w-full object-cover" /> : initial}
          </span>
        </button>
        <AnimatePresence>
          {isMenuOpen && (
            <motion.div
              role="menu"
              initial={{ opacity: 0, y: -6, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -6, scale: 0.97 }}
              transition={{ duration: 0.18 }}
              className="panel absolute right-0 mt-2 w-64 origin-top-right p-2"
            >
              <p className="px-3 pb-2 pt-1 font-mono text-xs text-mist">{user.email}</p>
              <Link role="menuitem" href="/dashboard/settings" onClick={() => setMenuOpen(false)} className="block rounded-xl px-3 py-2 text-sm hover:bg-haze">
                Settings &amp; API keys
              </Link>
              <Link role="menuitem" href="/playground" target="_blank" rel="noopener noreferrer" className="block rounded-xl px-3 py-2 text-sm hover:bg-haze">
                Open the demo playground ↗
              </Link>
              <button role="menuitem" type="button" onClick={handleSignOut} className="block w-full rounded-xl px-3 py-2 text-left text-sm text-ember hover:bg-haze">
                Sign out
              </button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </header>
  );
}
