import { Journey } from "@/components/Journey";
import { AddExpense } from "@/components/AddExpense";
import { AppShell } from "@/components/AppShell";
import { Costs } from "@/components/Costs";
import { Checklist, Planner, RouteLink } from "@/components/Planner";
import { TripNotes } from "@/components/TripNotes";
import { PlanSwitch } from "@/components/PlanSwitch";
import photos from "@/data/photos.json";
import { STOPS } from "@/data/stops";

export default function Home() {
  return (
    <AppShell>
      <nav className="top" aria-label="Main">
        <PlanSwitch />
        <div className="top-links">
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
            {STOPS.flatMap((s) =>
              ((photos as Record<string, { page: string; by: string; lic: string; licUrl: string }[]>)[s.id] ?? []).map((p) => (
                <li key={p.page}>
                  {s.name}: <a href={p.page}>{p.by}</a>, {p.licUrl ? <a href={p.licUrl}>{p.lic}</a> : p.lic}
                </li>
              )),
            )}
            <li>Photos are from Wikimedia Commons, resized.</li>
            <li>
              Satellite imagery: <a href="https://cloudless.eox.at">Sentinel-2 cloudless</a> by EOX IT Services GmbH (contains modified Copernicus
              Sentinel data 2016), <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>, colours adjusted.
            </li>
            <li>Roads © OpenStreetMap contributors, routed with OSRM. Elevation: AWS Terrain Tiles (SRTM, GMTED2010, ETOPO1).</li>
          </ul>
        </details>
      </footer>
      <AddExpense />
    </AppShell>
  );
}
