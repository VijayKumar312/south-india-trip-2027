import { Journey } from "@/components/Journey";
import { Checklist, Costs, Planner } from "@/components/Planner";
import photos from "@/data/photos.json";
import { MAPS_URL, STOPS } from "@/data/stops";

export default function Home() {
  return (
    <>
      <nav className="top" aria-label="Main">
        <a href="#route" className="top-name">South India 2027</a>
        <div>
          <a href="#days">Days</a>
          <a href="#costs">Costs</a>
          <a href="#before">Before you leave</a>
        </div>
      </nav>
      <main>
        <Journey />
        <div className="desk">
          <Planner />
          <Costs />
          <Checklist />
        </div>
      </main>
      <footer>
        <p>
          <a href={MAPS_URL} target="_blank" rel="noreferrer">Open the full route in Google Maps</a>
        </p>
        <p>
          Distances come from OpenStreetMap routing. Drive times add 20% for traffic and ghats. Opening hours were checked in December 2026 and
          change often, so confirm before you go.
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
            <li>Roads © OpenStreetMap contributors, routed with OSRM. Elevation: AWS Terrain Tiles (SRTM, GMTED2010, ETOPO1).</li>
          </ul>
        </details>
      </footer>
    </>
  );
}
