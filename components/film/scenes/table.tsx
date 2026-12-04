"use client";

import { motion, useTransform } from "motion/react";
import type { AssetKey } from "@/lib/assets";
import { FilmScene, useBeat, useLocalTime } from "../engine";
import { Copy, EASE, Floor, Kicker, Pop, Prop, SPRING, TypeOn } from "../parts";
import { Say } from "../say";

/* ── G the ghosts, behind a table ── */

const TABLE: { asset: AssetKey; name: string; role: string; line: string; at: number }[] = [
  { asset: "wren", name: "WREN", role: "first-timer", line: "“which one is the real button?”", at: 1.1 },
  { asset: "dash", name: "DASH", role: "in a hurry", line: "“four seconds. go.”", at: 1.7 },
  { asset: "tabby", name: "TABBY", role: "keyboard only", line: "“tab · tab · enter”", at: 2.3 },
];

function Seat({ i }: { i: number }) {
  const g = TABLE[i];
  const up = useBeat(g.at);
  const talks = useBeat(8 + i * 1.4);
  return (
    <div className="relative flex flex-1 flex-col items-center">
      <motion.p
        initial={false}
        animate={talks ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 16, scale: 0.9 }}
        transition={{ duration: 0.6, ease: EASE }}
        className="absolute -top-[3vh] left-[58%] z-10 whitespace-nowrap rounded-[22px] rounded-bl-md bg-paper px-4 py-2 font-serif text-[clamp(15px,1.35vw,24px)] italic text-ink shadow-[0_16px_30px_-18px_rgba(0,0,0,0.5)] max-md:-top-[10vh] max-md:left-[8%] max-md:w-[30vw] max-md:whitespace-normal max-md:px-3 max-md:text-[13px] max-md:leading-snug"
      >
        {g.line}
      </motion.p>
      <motion.div initial={false} animate={up ? { y: "0%", opacity: 1 } : { y: "70%", opacity: 0 }} transition={up ? SPRING : { duration: 0.3 }} className="w-[min(25vw,330px)] max-md:-mx-[3vw] max-md:w-[38vw]">
        <div className="[animation:idle-sway_5s_ease-in-out_infinite]" style={{ animationDelay: `${i * -1.3}s` }}>
          <Prop asset={g.asset} sizes="330px" shadow={false} />
        </div>
      </motion.div>
    </div>
  );
}

function Tent({ i }: { i: number }) {
  const g = TABLE[i];
  const on = useBeat(5 + i * 0.55);
  return (
    <motion.div initial={false} animate={on ? { rotateX: 0, opacity: 1 } : { rotateX: 90, opacity: 0 }} transition={{ duration: 0.7, ease: EASE }} className="origin-bottom rounded-[3px] bg-paper px-4 py-2 text-center font-mono text-[12px] text-ink shadow-[0_12px_20px_-12px_rgba(0,0,0,0.4)] max-md:px-2.5">
      {g.name} <span className="opacity-50 max-md:hidden">· {g.role}</span>
    </motion.div>
  );
}

export function GhostsScene() {
  return (
    <FilmScene id="ghosts">
      <Copy>
        <Kicker>the ghosts</Kicker>
        <Say at={0.6} gap={1.3} serif={["small"]} phrases={["three of them,", "each wanting", "one small thing."]} />
      </Copy>
      <div className="absolute inset-x-[3vw] bottom-[27vh] flex items-end justify-around">
        {TABLE.map((g, i) => (
          <Seat key={g.name} i={i} />
        ))}
      </div>
      <div className="tablecloth absolute inset-x-0 bottom-0 h-[30vh]" />
      <div className="absolute inset-x-[3vw] bottom-[21vh] flex justify-around [perspective:600px]">
        {TABLE.map((g, i) => (
          <Tent key={g.name} i={i} />
        ))}
      </div>
    </FilmScene>
  );
}

/* ── 1. a door you own ── */

function AllowList() {
  return (
    <div className="mt-8 flex flex-col items-start gap-2">
      <Pop at={4.6} from={{ opacity: 0, x: -30 }} to={{ opacity: 1, x: 0 }} className="flex flex-wrap items-center gap-2">
        <span className="pill pill-paper min-w-[min(80vw,360px)] font-mono !font-normal">
          <span className="opacity-40">https://</span>
          <TypeOn at={4.9} text="localhost:3000/playground" />
        </span>
        <Pop at={6.4} from={{ opacity: 0, scale: 0.6 }} to={{ opacity: 1, scale: 1 }} transition={{ type: "spring", stiffness: 380, damping: 16 }}>
          <span className="pill pill-ink">
            allowed <i className="dot !bg-mint" aria-hidden />
          </span>
        </Pop>
      </Pop>
      <Pop at={7.6} from={{ opacity: 0, x: -30 }} to={{ opacity: 1, x: 0 }} className="flex flex-wrap items-center gap-2">
        <span className="pill pill-ghost font-mono !font-normal line-through decoration-tomato decoration-2">https://somebody-elses.bank</span>
        <span className="pill bg-tomato text-paper">never</span>
      </Pop>
    </div>
  );
}

function DoorInner() {
  const t = useLocalTime();
  const glow = useTransform(t, [8, 12.6], [0, 1]);
  const scale = useTransform(t, [9, 13], [1, 1.12]);
  return (
    <>
      <Floor color="#ffabc8" height="28vh" />
      <Copy className="max-w-[56vw] max-md:max-w-none">
        <Kicker>give them a door</Kicker>
        <Say at={0.4} gap={1.2} serif={["own."]} phrases={["A door you own.", "\nGhosts never wander", "past it."]} className="!text-cap" />
        <AllowList />
      </Copy>
      <motion.div style={{ scale }} className="absolute bottom-[17vh] left-[68%] w-[min(22vw,320px)] -translate-x-1/2 origin-bottom max-md:bottom-[13vh] max-md:left-1/2 max-md:w-[50vw]">
        <Pop at={0.2} from={{ opacity: 0, y: 120 }} to={{ opacity: 1, y: 0 }} transition={SPRING}>
          <Prop asset="door" sizes="320px" />
        </Pop>
        <motion.i aria-hidden style={{ opacity: glow }} className="pointer-events-none absolute left-1/2 top-[45%] h-[90%] w-[140%] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[radial-gradient(closest-side,rgba(255,196,120,0.9),transparent)]" />
      </motion.div>
    </>
  );
}

export function DoorScene() {
  return (
    <FilmScene id="door">
      <DoorInner />
    </FilmScene>
  );
}

/* ── 2. one errand, in plain words ── */

const OTHER_ERRANDS = ["find the Pro price", "book a demo for Tuesday", "change my email"];

export function ErrandScene() {
  return (
    <FilmScene id="errand">
      <Floor color="#26512f" height="22vh" />
      <Copy className="max-w-[52vw] max-md:max-w-none">
        <Kicker>give them an errand</Kicker>
        <Say at={0.5} gap={1.3} serif={["person"]} phrases={["One sentence,", "the way a person", "would say it."]} className="!text-cap" />
        <div className="mt-8 flex flex-wrap gap-2">
          {OTHER_ERRANDS.map((e, i) => (
            <Pop key={e} at={7 + i * 0.6} from={{ opacity: 0, y: 24, rotate: -4 }} to={{ opacity: 1, y: 0, rotate: i % 2 ? 1.5 : -1.5 }}>
              <span className="pill pill-ghost font-serif !text-[20px] !font-normal italic max-md:!h-9 max-md:!text-[16px]">“{e}”</span>
            </Pop>
          ))}
        </div>
      </Copy>
      <div className="absolute bottom-[12vh] right-[10vw] w-[min(30vw,430px)] max-md:bottom-[10vh] max-md:right-[18vw] max-md:w-[64vw]">
        <Pop at={0.1} from={{ opacity: 0, y: 140 }} to={{ opacity: 1, y: 0 }} transition={SPRING}>
          <div className="relative">
            <Prop asset="errand" sizes="430px" />
            {/* Handwriting on the blank note the ghost is holding. */}
            <div className="absolute left-[24%] right-[24%] top-[54%] text-center font-serif text-[clamp(15px,1.7vw,30px)] italic leading-[1.15] text-ink max-md:text-[14px]">
              <TypeOn at={3.8} text="Subscribe to the newsletter." speed={55} caret={false} />
            </div>
          </div>
        </Pop>
      </div>
    </FilmScene>
  );
}
