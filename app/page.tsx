import { FilmIndex, FilmReader, LandingHud } from "@/components/landing/landing-hud";
import { Film } from "@/components/landing/film";
import { DoorScene, ErrandScene, GhostsScene, OpenScene, WhatScene } from "@/components/landing/scenes-a";
import { FrictionScene, HateScene, HesitateScene, OutroScene, ReleaseScene, ReportScene, RerunScene } from "@/components/landing/scenes-b";
import { assetAvailability } from "@/lib/assets-server";
import { getUser } from "@/lib/session";

export default async function Home() {
  const [user, assets] = [await getUser(), assetAvailability()];
  const isSignedIn = Boolean(user);
  return (
    <Film>
      <a href="/log" className="pill pill-pink fixed left-4 top-4 z-[90] -translate-y-24 focus:translate-y-0">
        Skip to the text
      </a>
      <div className="grain" aria-hidden />
      <LandingHud isSignedIn={isSignedIn} />
      <FilmIndex isSignedIn={isSignedIn} />
      <FilmReader />
      <main>
        <OpenScene assets={assets} />
        <WhatScene />
        <GhostsScene assets={assets} />
        <DoorScene assets={assets} />
        <ErrandScene assets={assets} />
        <ReleaseScene assets={assets} />
        <HesitateScene assets={assets} />
        <FrictionScene assets={assets} />
        <ReportScene />
        <RerunScene assets={assets} />
        <HateScene />
        <OutroScene isSignedIn={isSignedIn} />
      </main>
    </Film>
  );
}
