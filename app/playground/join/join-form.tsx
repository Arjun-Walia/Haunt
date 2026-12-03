"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";

const INPUT = "mt-1 w-full rounded-lg border border-[#d8cfbd] bg-white px-4 py-3 text-lg";

/** Bug 3: a required, 12px "agree" checkbox, and an error that never says what's wrong. */
export function JoinForm({ fixed }: { fixed: boolean }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [agreed, setAgreed] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const again = String(data.get("again") ?? "").trim();
    if (!email.includes("@")) return setError(fixed ? "That email needs an @ sign." : "Something went wrong.");
    if (email !== again) return setError(fixed ? "The two email addresses don't match." : "Something went wrong.");
    if (!agreed) return setError(fixed ? "Please tick the box to agree to the terms." : "Something went wrong.");
    router.push(fixed ? "/playground/welcome?fixed=1" : "/playground/welcome");
  }

  return (
    <form onSubmit={handleSubmit} className="mt-10 space-y-6" noValidate>
      <label className="block">
        <span className="text-sm font-semibold">Email</span>
        <input name="email" type="email" autoComplete="email" className={INPUT} />
      </label>
      <label className="block">
        <span className="text-sm font-semibold">Email again</span>
        <input name="again" type="email" className={INPUT} />
      </label>
      <label className={fixed ? "flex items-center gap-3 text-base" : "flex items-center gap-1 text-[11px] text-[#a99f8e]"}>
        <input
          type="checkbox"
          checked={agreed}
          onChange={(e) => setAgreed(e.target.checked)}
          className={fixed ? "h-6 w-6 accent-[#c2410c]" : "h-3 w-3"}
        />
        I agree to the terms
      </label>
      {error && (
        <p role="alert" className="rounded-lg bg-[#fde4d8] px-4 py-3 text-[#9a3412]">
          {error}
        </p>
      )}
      <button type="submit" className="w-full rounded-full bg-[#2b2620] py-4 text-lg font-semibold text-white">
        Subscribe
      </button>
    </form>
  );
}
