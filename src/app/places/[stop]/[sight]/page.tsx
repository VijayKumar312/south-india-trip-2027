import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { SightPage } from "@/components/SightPage";
import { PlaceWaiting } from "@/components/StopPlaces";
import { SIGHTS } from "@/data/places";

type Props = PageProps<"/places/[stop]/[sight]">;

export const generateStaticParams = () => SIGHTS.map((s) => ({ stop: s.stop, sight: s.id }));

const find = (stop: string, sight: string) => SIGHTS.find((s) => s.stop === stop && s.id === sight);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { stop, sight } = await params;
  const found = find(stop, sight);
  return { title: found ? `${found.name}, South India 2027` : "Not found" };
}

/** Opens at once with its outline, like the page of a stop. */
export default function Page({ params }: Props) {
  return (
    <Suspense fallback={<PlaceWaiting />}>
      <Sight params={params} />
    </Suspense>
  );
}

async function Sight({ params }: Pick<Props, "params">) {
  const { stop, sight } = await params;
  if (!find(stop, sight)) notFound();
  return <SightPage key={`${stop}/${sight}`} stop={stop} sight={sight} />;
}
