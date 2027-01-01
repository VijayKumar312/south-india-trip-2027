import type { Metadata } from "next";
import { Places } from "@/components/Places";

export const metadata: Metadata = { title: "Our places, South India 2027", description: "Every place on our road trip, with search, filters and sorting." };

export default function PlacesPage() {
  return <Places />;
}
