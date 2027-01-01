import Link from "next/link";
import { Journey } from "@/components/Journey";
import { AddExpense } from "@/components/AddExpense";
import { AppShell } from "@/components/AppShell";
import { Costs } from "@/components/Costs";
import { PhotoCredits } from "@/components/Credits";
import { Checklist, Planner, RouteLink } from "@/components/Planner";
import { ToTop } from "@/components/ToTop";
import { TripNotes } from "@/components/TripNotes";
import { PlanSwitch } from "@/components/PlanSwitch";

export default function Home() {
  return (
    <AppShell>
      <nav className="top" aria-label="Main">
        <PlanSwitch />
        <div className="top-links">
          <Link href="/places">Places</Link>
          <a href="#days">Days</a>
          <a href="#costs">Costs</a>
          <a href="#before">Checklist</a>
          <a href="#notes">Notes</a>
        </div>
      </nav>
      <main>
        <Journey />
        <div className="desk">
          <Planner />
          <Costs />
          <Checklist />
          <TripNotes />
        </div>
      </main>
      <footer>
        <p>
          <RouteLink />
        </p>
        <p>
          Distances come from OpenStreetMap routing. Our drive times allow for traffic and ghat roads, but not for stops. We checked opening hours in December 2026,
          and they change often, so we confirm before we go.
        </p>
        <details>
          <summary>Photo and map credits</summary>
          <ul>
            <PhotoCredits />
            <li>
              Satellite imagery: <a href="https://cloudless.eox.at">Sentinel-2 cloudless</a> by EOX IT Services GmbH (contains modified Copernicus
              Sentinel data 2016), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, colours adjusted.
            </li>
            <li>Roads © OpenStreetMap contributors, routed with OSRM. Elevation: AWS Terrain Tiles (SRTM, GMTED2010, ETOPO1).</li>
          </ul>
        </details>
      </footer>
      <AddExpense />
      <ToTop />
    </AppShell>
  );
}
