"use client";

import Link from "next/link";
import { motion, useTransform } from "motion/react";
import { GHOSTS_HATE, GHOSTS_LOVE } from "@/lib/landing";
import { FilmScene, useBeat, useFilm, useLocalTime } from "../engine";
import { Copy, Counter, EASE, Floor, Kicker, Pop, Prop, SPRING } from "../parts";
import { Say } from "../say";

/* ── 6. the report ── */

const ISSUES = [
  { sev: "critical", title: "“Get the letter” can’t be reached by keyboard", who: "Tabby", c: "#e83729" },
  { sev: "high", title: "Error says “something went wrong” and nothing else", who: "Wren · Dash", c: "#fc4109" },
  { sev: "medium", title: "Focus ring is invisible", who: "Tabby", c: "#c9a227" },
];

export function ReportScene() {
  return (
    <FilmScene id="report">
      <Floor color="#26512f" height="20vh" />
      <Copy className="max-w-[60vw] max-md:max-w-none">
        <Kicker>read the report</Kicker>
        <Say at={0.5} gap={1.3} serif={["happened."]} phrases={["Every snag, ranked,", "with the screenshot", "where it happened."]} className="!text-cap" />
      </Copy>
      <div className="absolute inset-x-[var(--pad)] top-[38vh] z-10 grid max-w-4xl gap-5 md:grid-cols-3 max-md:top-[34vh] max-md:gap-3">
        {ISSUES.map((issue, i) => (
          <Pop key={issue.title} at={4.8 + i * 0.55} from={{ opacity: 0, y: "-90vh", rotate: i % 2 ? 12 : -12 }} to={{ opacity: 1, y: 0, rotate: i % 2 ? 1.6 : -1.6 }} transition={{ type: "spring", stiffness: 120, damping: 15 }}>
            <div className="polaroid">
              <span className="relative block aspect-[16/10] overflow-hidden rounded-[3px] bg-[#fbf7ee] p-3 max-md:hidden">
                <i className="block h-2 w-1/3 rounded bg-ink/15" />
                <i className="mt-2 block h-4 w-3/4 rounded bg-ink/80" />
                <i className="mt-3 block h-5 w-1/2 rounded-full" style={{ background: i === 0 ? "#c2410c" : "rgba(32,30,31,.15)" }} />
                <span className="absolute bottom-2 right-2 font-mono text-[10px] opacity-50">step {7 + i * 2}.jpg</span>
              </span>
              <span className="mt-3 inline-block rounded-full px-2 py-0.5 font-mono text-[11px] text-paper max-md:mt-0" style={{ background: issue.c }}>
                {issue.sev}
              </span>
              <span className="mt-2 block text-[15px] font-bold leading-tight">{issue.title}</span>
              <span className="mt-1 block font-mono text-[11px] opacity-60">hit by {issue.who}</span>
            </div>
          </Pop>
        ))}
      </div>
      <div className="absolute right-[6vw] top-[16vh] z-20 w-[min(15vw,210px)] max-md:bottom-[13vh] max-md:right-[3vw] max-md:top-auto max-md:w-[34vw]">
        <Pop at={7.6} from={{ opacity: 0, scale: 2.6, rotate: -30 }} to={{ opacity: 1, scale: 1, rotate: -12 }} transition={{ type: "spring", stiffness: 420, damping: 14 }}>
          <Prop asset="reportStamp" sizes="210px" shadow={false} />
        </Pop>
      </div>
      <Pop at={9} from={{ opacity: 0, y: 20 }} to={{ opacity: 1, y: 0 }} className="absolute bottom-[6vh] left-[var(--pad)] z-20">
        <span className="pill pill-ink">
          copy as GitHub issue <i className="dot" aria-hidden />
        </span>
      </Pop>
    </FilmScene>
  );
}

/* ── 7. fix one thing, send them again ── */

function RerunInner() {
  const t = useLocalTime();
  return (
    <>
      <Floor color="#0f3ed4" height="22vh" />
      <Copy>
        <Kicker>fix one thing, send them again</Kicker>
        <Say at={0.6} gap={1.2} serif={["again."]} phrases={["Fix one thing.", "Send them again."]} />
      </Copy>
      <Pop at={3.4} className="absolute left-[var(--pad)] top-[48vh] z-10 flex items-end gap-[5vw]">
        <div>
          <p className="font-mono text-[13px] opacity-60">friction, before</p>
          <p className="font-display text-[clamp(72px,10vw,190px)] font-extrabold leading-none tracking-[-0.045em] text-tomato">74</p>
        </div>
        <div>
          <p className="font-mono text-[13px] opacity-60">after</p>
          <Counter t={t} range={[4.2, 8.8]} values={[74, 12]} className="font-display text-[clamp(72px,10vw,190px)] font-extrabold leading-none tracking-[-0.045em] tabular-nums" />
        </div>
      </Pop>
      <div className="absolute bottom-[15vh] right-[12vw] w-[min(13vw,190px)] origin-bottom-left max-md:bottom-[17vh] max-md:right-[8vw] max-md:w-[30vw]">
        <Pop at={1.4} from={{ opacity: 0, y: 200 }} to={{ opacity: 1, y: 0 }} transition={SPRING}>
          <div className="origin-left [animation:flag-wave_2.6s_ease-in-out_infinite]">
            <Prop asset="flag" sizes="190px" />
          </div>
        </Pop>
      </div>
    </>
  );
}

export function RerunScene() {
  return (
    <FilmScene id="rerun">
      <RerunInner />
    </FilmScene>
  );
}

/* ── ± things ghosts hate / love, on lined paper with a pink highlighter ── */

function Line({ text, at }: { text: string; at: number }) {
  const on = useBeat(at);
  const marked = useBeat(at + 0.35);
  return (
    <motion.li initial={false} animate={on ? { opacity: 1, x: 0 } : { opacity: 0, x: -16 }} transition={{ duration: 0.5, ease: EASE }} className="min-h-8 leading-8">
      <span className={`highlight ${marked ? "is-on" : ""}`}>{text}</span>
    </motion.li>
  );
}

export function HateScene() {
  return (
    <FilmScene id="hate" className="notebook [--margin:min(9vw,120px)]">
      <div className="absolute inset-y-0 left-[calc(min(9vw,120px)+24px)] right-[var(--pad)] top-[max(15vh,112px)] grid gap-12 md:grid-cols-2">
        <div>
          <Pop at={0.4} from={{ opacity: 0, y: 10 }} to={{ opacity: 1, y: 0 }}>
            <p className="md-h mb-6 text-[clamp(20px,1.8vw,30px)]" data-md="±">
              things ghosts hate
            </p>
          </Pop>
          <ul className="text-[clamp(16px,1.4vw,22px)]">
            {GHOSTS_HATE.map((l, i) => (
              <Line key={l} text={l} at={1.2 + i * 0.85} />
            ))}
          </ul>
        </div>
        <div>
          <Pop at={7.8} from={{ opacity: 0, y: 10 }} to={{ opacity: 1, y: 0 }}>
            <p className="md-h mb-6 text-[clamp(20px,1.8vw,30px)]" data-md="±">
              things ghosts love
            </p>
          </Pop>
          <ul className="text-[clamp(16px,1.4vw,22px)]">
            {GHOSTS_LOVE.map((l, i) => (
              <Line key={l} text={l} at={8.6 + i * 0.85} />
            ))}
          </ul>
        </div>
      </div>
    </FilmScene>
  );
}

/* ── — the ghosts. ── */

function OutroInner({ isSignedIn }: { isSignedIn: boolean }) {
  const { setReaderOpen } = useFilm();
  const t = useLocalTime();
  const peek = useTransform(t, [4.6, 7], ["40%", "0%"]);
  const signed = useBeat(5);
  return (
    <>
      <Copy>
        <Say at={0.5} gap={1.4} phrases={["Every app is haunted."]} dropDot />
        <Say at={2.2} gap={1.2} serif={["Might", "as", "well", "know", "by", "whom."]} phrases={["Might as well", "know by whom."]} className="text-pink" />
        <motion.p initial={false} animate={signed ? { opacity: 1, y: 0 } : { opacity: 0, y: 14 }} transition={{ duration: 0.8, ease: EASE }} className="mt-6 font-serif text-[clamp(24px,2.4vw,44px)] italic">
          — the ghosts.
        </motion.p>
      </Copy>
      <motion.div style={{ x: peek }} className="absolute bottom-0 right-[3vw] w-[min(26vw,380px)] max-md:right-[-2vw] max-md:w-[46vw]">
        <Prop asset="authDoor" sizes="380px" shadow={false} />
      </motion.div>
      <Pop at={6} className="absolute bottom-[8vh] left-[var(--pad)] z-20 flex flex-wrap items-center gap-2 max-md:max-w-[52vw] max-md:flex-col max-md:items-start">
        <Link href={isSignedIn ? "/dashboard/new" : "/sign-up"} className="pill pill-pink">
          release the ghosts <i className="dot" aria-hidden />
        </Link>
        <button type="button" onClick={() => setReaderOpen(true)} className="pill pill-ghost">
          read the .log file
        </button>
        <Link href="/playground" className="pill pill-ghost">
          the demo target ↗
        </Link>
      </Pop>
      <p className="absolute bottom-3 left-[var(--pad)] font-mono text-[11px] uppercase tracking-[0.12em] opacity-50 max-md:hidden">haunt · ghosts use dummy data and never pay or delete</p>
    </>
  );
}

export function OutroScene({ isSignedIn }: { isSignedIn: boolean }) {
  return (
    <FilmScene id="outro">
      <OutroInner isSignedIn={isSignedIn} />
    </FilmScene>
  );
}

