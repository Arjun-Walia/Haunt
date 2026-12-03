import { FilmProvider } from "@/components/film/engine";
import { ChapterControls, FilmHud, FilmIndex, FilmReader } from "@/components/film/hud";
import { FrictionScene, HesitateScene, ReleaseScene } from "@/components/film/scenes/middle";
import { HateScene, OutroScene, ReportScene, RerunScene } from "@/components/film/scenes/closing";
import { OpenScene, WhatScene } from "@/components/film/scenes/opening";
import { DoorScene, ErrandScene, GhostsScene } from "@/components/film/scenes/table";
import { getUser } from "@/lib/session";

/** The landing film: one fixed stage, scenes driven by a single scroll timeline. */
export default async function Home() {
  const isSignedIn = Boolean(await getUser());
  return (
    <FilmProvider>
      <a href="/log" className="pill pill-pink fixed left-4 top-4 z-[90] -translate-y-24 focus:translate-y-0">
        Skip to the text
      </a>
      <div className="grain" aria-hidden />
      <FilmHud isSignedIn={isSignedIn} />
      <FilmIndex isSignedIn={isSignedIn} />
      <FilmReader />
      <ChapterControls />
      <main>
        <OpenScene />
        <WhatScene />
        <GhostsScene />
        <DoorScene />
        <ErrandScene />
        <ReleaseScene />
        <HesitateScene />
        <FrictionScene />
        <ReportScene />
        <RerunScene />
        <HateScene />
        <OutroScene isSignedIn={isSignedIn} />
      </main>
    </FilmProvider>
  );
}
