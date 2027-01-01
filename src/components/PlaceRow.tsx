import Image from "next/image";
import Link from "next/link";
import { chanceOf, typeOf, type Place } from "@/lib/places";
import { PHOTOS } from "./Viewer";

/** The same size as on the route, so the copies kept for no signal work on every page. */
export const PHOTO_SIZES = "(max-width: 760px) 92vw, 440px";
export const mapsSearch = (q: string) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;

/** One place in a list. `day` is shown where the heading does not already say it, and `where` is off on the stop's own page. */
export function PlaceRow({ place: p, day = "", where = true }: { place: Place; day?: string; where?: boolean }) {
  const photo = p.main ? PHOTOS[p.stop.id]?.[0] : undefined;
  const when = [day, p.time].filter(Boolean).join(", ");
  return (
    <li data-main={p.main || undefined}>
      <div>
        <h3>
          <a href={mapsSearch(p.q)} target="_blank" rel="noreferrer">{p.name}<span className="sr">, on Google Maps</span></a>
          {p.main && <i lang={p.stop.lang}>{p.stop.native}</i>}
        </h3>
        <p className="place-what">
          {when && <b>{when}</b>}
          {typeOf(p).one}{where && ` in ${p.main ? p.stop.state : p.stop.name}`}
          {p.chance !== "planned" && <em>{chanceOf(p).name}</em>}
        </p>
        <p>{p.note}</p>
        {p.main && <Link className="place-more" href={`/places/${p.stop.id}`}>What we do here<span className="sr">, {p.name}</span></Link>}
      </div>
      {photo && <Image src={photo.src} alt={photo.alt} width={photo.w} height={photo.h} sizes={PHOTO_SIZES} />}
    </li>
  );
}
