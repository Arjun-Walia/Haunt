"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { motion } from "motion/react";
import { Statement } from "@/components/ui/statement";
import { authClient } from "@/lib/auth-client";

type Mode = "sign-in" | "sign-up";

type Props = {
  mode: Mode;
  next: string;
  providers: { github: boolean; google: boolean };
  canSignUp: boolean;
};

const COPY: Record<Mode, { stamp: string; title: string; lead: string; cta: string }> = {
  "sign-in": {
    stamp: "door creaks",
    title: "Welcome back",
    lead: "Your ghosts kept the lights on.",
    cta: "let me in",
  },
  "sign-up": {
    stamp: "new occupant",
    title: "Move in",
    lead: "One account, three ghosts, no séance required.",
    cta: "create my account",
  },
};

function GithubMark() {
  return (
    <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden fill="currentColor">
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
    </svg>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden>
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.2 1.3-1.6 3.9-5.5 3.9-3.3 0-6-2.7-6-6.1s2.7-6.1 6-6.1c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.8 3.3 14.6 2.3 12 2.3 6.6 2.3 2.3 6.6 2.3 12s4.3 9.7 9.7 9.7c5.6 0 9.3-3.9 9.3-9.5 0-.6-.1-1.1-.2-1.6H12Z" />
    </svg>
  );
}

export function AuthForm({ mode, next, providers, canSignUp }: Props) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const copy = COPY[mode];
  const hasSocial = providers.github || providers.google;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    const data = new FormData(event.currentTarget);
    const email = String(data.get("email") ?? "").trim();
    const password = String(data.get("password") ?? "");
    const name = String(data.get("name") ?? "").trim();
    startTransition(async () => {
      const result =
        mode === "sign-in"
          ? await authClient.signIn.email({ email, password })
          : await authClient.signUp.email({ email, password, name: name || email.split("@")[0] });
      if (result.error) {
        setError(result.error.message ?? "That didn't work. Check the details and try again.");
        return;
      }
      router.replace(next);
      router.refresh();
    });
  }

  function handleSocial(provider: "github" | "google") {
    setError(null);
    startTransition(async () => {
      const result = await authClient.signIn.social({ provider, callbackURL: next });
      if (result?.error) setError(result.error.message ?? `Couldn't start ${provider} sign-in.`);
    });
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 24 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
      className="w-full max-w-md"
    >
      <p className="md-h mb-4 text-[15px]" data-md="##">
        {copy.stamp}
      </p>
      <Statement text={copy.title} className="!text-[clamp(48px,6vw,96px)]" />
      <p className="mt-4 font-serif text-[26px] italic leading-snug opacity-80">{copy.lead}</p>

      {hasSocial && (
        <div className="mt-10 grid gap-3 sm:grid-cols-2">
          {providers.github && (
            <button type="button" onClick={() => handleSocial("github")} disabled={isPending} className="pill pill-ghost justify-center">
              <GithubMark /> GitHub
            </button>
          )}
          {providers.google && (
            <button type="button" onClick={() => handleSocial("google")} disabled={isPending} className="pill pill-ghost justify-center">
              <GoogleMark /> Google
            </button>
          )}
        </div>
      )}
      {hasSocial && (
        <div className="my-8 flex items-center gap-4 opacity-60">
          <span className="h-px flex-1 bg-paper/20" />
          <span className="font-mono text-[12px]">or with email</span>
          <span className="h-px flex-1 bg-paper/20" />
        </div>
      )}

      <form onSubmit={handleSubmit} className={`space-y-5 ${hasSocial ? "" : "mt-10"}`}>
        {mode === "sign-up" && (
          <div>
            <label htmlFor="name" className="label">What should the ghosts call you?</label>
            <input id="name" name="name" autoComplete="name" className="field" placeholder="Casper" maxLength={60} />
          </div>
        )}
        <div>
          <label htmlFor="email" className="label">Email</label>
          <input id="email" name="email" type="email" required autoComplete="email" className="field" placeholder="you@studio.dev" />
        </div>
        <div>
          <label htmlFor="password" className="label">Password {mode === "sign-up" && <span className="normal-case tracking-normal">· 10+ characters</span>}</label>
          <input
            id="password"
            name="password"
            type="password"
            required
            minLength={10}
            autoComplete={mode === "sign-in" ? "current-password" : "new-password"}
            className="field"
          />
        </div>
        {error && (
          <p role="alert" className="rounded-[6px] bg-tomato px-4 py-3 font-mono text-[13px] text-paper">
            {error}
          </p>
        )}
        <button type="submit" disabled={isPending} className="pill pill-pink w-full justify-center disabled:opacity-60">
          {isPending ? "opening the door…" : copy.cta}
          {!isPending && <i className="dot" aria-hidden />}
        </button>
      </form>

      <p className="mt-8 font-mono text-[13px] opacity-80">
        {mode === "sign-in" ? (
          canSignUp ? (
            <>
              New here? <Link href={`/sign-up?next=${encodeURIComponent(next)}`} className="underline decoration-pink underline-offset-4">Create an account</Link>
            </>
          ) : (
            "Sign-ups are closed on this server."
          )
        ) : (
          <>
            Already haunting? <Link href={`/sign-in?next=${encodeURIComponent(next)}`} className="underline decoration-pink underline-offset-4">Sign in</Link>
          </>
        )}
      </p>
    </motion.div>
  );
}
