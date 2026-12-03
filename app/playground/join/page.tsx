import { isFixed } from "../bugs";
import { JoinForm } from "./join-form";

export default async function JoinPage({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const fixed = isFixed(await searchParams);
  return (
    <>
      {!fixed && <style>{`.lp *:focus, .lp *:focus-visible { outline: none !important; box-shadow: none !important; }`}</style>}
      <main className="lp mx-auto max-w-xl px-6 py-16">
        <p className="mb-3 font-mono text-xs uppercase tracking-[0.2em] text-[#8a7f6d]">Lantern Post</p>
        <h1 className="text-5xl leading-tight italic">Join the list</h1>
        <p className="mt-3 text-lg text-[#5b5246]">One letter a week. That&apos;s the whole deal.</p>
        <JoinForm fixed={fixed} />
      </main>
    </>
  );
}
