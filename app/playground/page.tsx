import Link from "next/link";
import { FakeCta } from "./fake-cta";
import { isFixed, keepFixed } from "./bugs";

export default async function PlaygroundHome({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const fixed = isFixed(await searchParams);
  return (
    <>
      {/* Bug 2: focus outlines removed for the whole site. */}
      {!fixed && <style>{`.lp *:focus, .lp *:focus-visible { outline: none !important; box-shadow: none !important; }`}</style>}
      <div className="lp">
        <header className="mx-auto flex max-w-5xl items-center justify-between px-6 py-6">
          <Link href={keepFixed("/playground", fixed)} className="text-2xl font-semibold italic">
            Lantern Post
          </Link>
          <nav className="flex gap-6 text-sm">
            <Link href={keepFixed("/playground#about", fixed)}>About</Link>
            <Link href={keepFixed("/playground#archive", fixed)}>Archive</Link>
            <Link href={keepFixed("/playground#letters", fixed)}>Letters</Link>
          </nav>
        </header>
        <main className="mx-auto max-w-5xl px-6">
          <section className="grid gap-10 py-16 md:grid-cols-[1.4fr_1fr] md:items-end">
            <div>
              <p className="mb-4 font-mono text-xs uppercase tracking-[0.2em] text-[#8a7f6d]">a weekly letter · est. 2026</p>
              <h1 className="text-6xl leading-[0.95] font-medium md:text-7xl">
                One good idea,
                <br />
                <em>every Sunday night.</em>
              </h1>
              <p className="mt-6 max-w-md text-lg text-[#5b5246]">
                Lantern Post is a short letter about the small design decisions that make software feel kind. Free, no tracking pixels, unsubscribe in one click.
              </p>
            </div>
            <FakeCta fixed={fixed} />
          </section>
          <section id="about" className="grid gap-8 border-t border-[#e4dccb] py-14 md:grid-cols-3">
            {[
              ["Short", "Four minutes to read. If it takes longer, we cut it."],
              ["Specific", "Every letter names one real interface and one fix."],
              ["Quiet", "One email a week. Nothing else, ever."],
            ].map(([t, d]) => (
              <div key={t}>
                <h2 className="text-2xl italic">{t}</h2>
                <p className="mt-2 text-[#5b5246]">{d}</p>
              </div>
            ))}
          </section>
          <section id="archive" className="border-t border-[#e4dccb] py-14">
            <h2 className="mb-6 text-3xl">From the archive</h2>
            <ul className="space-y-3 text-lg">
              <li>No. 41 — The button that apologised</li>
              <li>No. 40 — Empty states are first impressions</li>
              <li>No. 39 — Why your error says &quot;oops&quot;</li>
            </ul>
          </section>
        </main>
        <footer className="mx-auto max-w-5xl border-t border-[#e4dccb] px-6 py-10 text-sm text-[#8a7f6d]">© Lantern Post. A pretend publication.</footer>
      </div>
    </>
  );
}
