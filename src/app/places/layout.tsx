import Link from "next/link";
import { PhotoCredits } from "@/components/Credits";
import { PlanSwitch } from "@/components/PlanSwitch";
import { ToTop } from "@/components/ToTop";
import { Tabs } from "@/components/Tabs";

/** The bars and credits around every places page. */
export default function PlacesLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="app" data-tab="places">
      <nav className="top" aria-label="Main">
        <PlanSwitch />
        <div className="top-links">
          <Link href="/#route">Route</Link>
          <Link href="/places" aria-current="true">Places</Link>
          <Link href="/#days">Days</Link>
          <Link href="/#costs">Costs</Link>
          <Link href="/#before">Checklist</Link>
          <Link href="/#notes">Notes</Link>
        </div>
      </nav>
      <main>{children}</main>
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
