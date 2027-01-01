import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { StopPlaces } from "@/components/StopPlaces";
import { PLANS } from "@/data/plans";

/** Every stop in any plan, except home. */
const STOPS = new Map(PLANS.flatMap((p) => p.stops).filter((s) => s.kind !== "home").map((s) => [s.id, s.name]));

export const generateStaticParams = () => [...STOPS.keys()].map((stop) => ({ stop }));

export async function generateMetadata({ params }: PageProps<"/places/[stop]">): Promise<Metadata> {
  const name = STOPS.get((await params).stop);
  return { title: name ? `${name}, South India 2027` : "Not found" };
}

export default async function StopPage({ params }: PageProps<"/places/[stop]">) {
  const { stop } = await params;
  if (!STOPS.has(stop)) notFound();
  return <StopPlaces key={stop} id={stop} />;
}
