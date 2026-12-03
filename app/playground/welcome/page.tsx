import Link from "next/link";

export default function Welcome() {
  return (
    <main className="mx-auto max-w-xl px-6 py-24 text-center">
      <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#8a7f6d]">Lantern Post</p>
      <h1 className="mt-4 text-6xl italic">You&apos;re in.</h1>
      <p className="mt-4 text-lg text-[#5b5246]">Subscribed. The first letter lands on Sunday night.</p>
      <Link href="/playground" className="mt-10 inline-block underline">
        Back to the front page
      </Link>
    </main>
  );
}
