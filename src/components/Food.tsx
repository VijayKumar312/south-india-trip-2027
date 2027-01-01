import { COURSES, FOOD } from "@/data/food";
import { PLANS } from "@/data/plans";
import { mapsSearch } from "./PlaceRow";

/** What a stop is known for, by course. The timing note belongs to Plan 1. */
export function Food({ stop, plan }: { stop: string; plan: string }) {
  const { when, dishes } = FOOD[stop];
  return (
    <div className="food">
      <h2 id="food">What we want to eat</h2>
      {plan === PLANS[0].id && <p>{when}</p>}
      {COURSES.filter((c) => dishes.some((d) => d.course === c)).map((c) => (
        <section key={c} aria-label={c}>
          <h3 className="place-day">{c}</h3>
          <ul>
            {dishes.filter((d) => d.course === c).map((d) => (
              <li key={d.name}>
                <h4>{d.name}</h4>
                <p className="food-tags"><span className="diet" data-diet={d.diet}>{d.diet}</span>{d.first && <b className="fact-ahead">Try this first</b>}</p>
                <p>{d.about}</p>
                {d.where && <a href={mapsSearch(d.where.q)} target="_blank" rel="noreferrer">{d.where.name}</a>}
              </li>
            ))}
          </ul>
        </section>
      ))}
      <p className="facts-note">We looked these up in January 2027. Shops close and change, so we check the map before we drive to one.</p>
    </div>
  );
}
