import type { Metadata } from "next";
import Link from "next/link";
import { PhotoCredits } from "@/components/Credits";
import { Places } from "@/components/Places";
import { PlanSwitch } from "@/components/PlanSwitch";
import { ToTop } from "@/components/ToTop";
import { Tabs } from "@/components/Tabs";

export const metadata: Metadata = { title: "Our places, South India 2027", description: "Every place on our road trip, with search, filters and sorting." };

export default function PlacesPage() {
  return (
    <div className="app" data-tab="places">
      <nav className="top" aria-label="Main">
        <PlanSwitch />
        <div className="top-links">
          <Link href="/#route">Route</Link>
          <Link href="/places" aria-current="page">Places</Link>
          <Link href="/#days">Days</Link>
          <Link href="/#costs">Costs</Link>
          <Link href="/#before">Checklist</Link>
          <Link href="/#notes">Notes</Link>
        </div>
      </nav>
      <main><Places /></main>
      <footer>
        <details>
          <summary>Photo credits</summary>
          <ul><PhotoCredits /></ul>
        </details>
      </footer>
      <ToTop />
      <Tabs tab="places" />
    </div>
  );
}
