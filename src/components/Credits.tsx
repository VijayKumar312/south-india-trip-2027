import photos from "@/data/photos.json";
import { STOPS } from "@/data/stops";

/** Who took the photos. Their licences ask us to say so wherever we show them. */
export function PhotoCredits() {
  return (
    <>
      {STOPS.flatMap((s) =>
        ((photos as Record<string, { page: string; by: string; lic: string; licUrl: string }[]>)[s.id] ?? []).map((p) => (
          <li key={p.page}>
            {s.name}: <a href={p.page}>{p.by}</a>, {p.licUrl ? <a href={p.licUrl}>{p.lic}</a> : p.lic}
          </li>
        )),
      )}
      <li>Photos are from Wikimedia Commons, resized.</li>
    </>
  );
}
