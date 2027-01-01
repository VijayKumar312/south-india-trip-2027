import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { PlaceWaiting, StopPlaces } from "@/components/StopPlaces";
import { PLANS } from "@/data/plans";

/** Every stop in any plan, except home. */
const STOPS = new Map(PLANS.flatMap((p) => p.stops).filter((s) => s.kind !== "home").map((s) => [s.id, s.name]));

export const generateStaticParams = () => [...STOPS.keys()].map((stop) => ({ stop }));

type Props = PageProps<"/places/[stop]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const name = STOPS.get((await params).stop);
  return { title: name ? `${name}, South India 2027` : "Not found" };
}

/** The page opens at once with its outline, which is the same for every stop, and then fills in. */
export default function StopPage({ params }: Props) {
  return (
    <Suspense fallback={<PlaceWaiting />}>
      <Stop params={params} />
    </Suspense>
  );
}

async function Stop({ params }: Pick<Props, "params">) {
  const { stop } = await params;
  if (!STOPS.has(stop)) notFound();
  return <StopPlaces key={stop} id={stop} />;
}
