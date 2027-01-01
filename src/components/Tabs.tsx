"use client";

import Link from "next/link";

export const TABS = [
  { id: "route", name: "Route", icon: "M6 21a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM18 8a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5ZM8.5 18.5H15a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h6.5" },
  { id: "places", name: "Places", icon: "M12 21c4.500-5 6.500-8.300 6.500-11a6.500 6.500 0 0 0-13 0c0 2.700 2 6 6.500 11ZM12 12.300a2.300 2.300 0 1 0 0-4.600 2.300 2.300 0 0 0 0 4.600Z" },
  { id: "days", name: "Days", icon: "M4 6.5h16v14H4zM4 11h16M8.5 3.5v5M15.500 3.5v5" },
  { id: "costs", name: "Costs", icon: "M6.500 4h11M6.500 9h11M6.500 4H10a5 5 0 0 1 0 10H6.500L15 21" },
  { id: "before", name: "Checklist", icon: "M3.500 6.500 5.500 8.500 9 4.500M3.500 16.500l2 2 3.500-4M13 7h7.500M13 17h7.500" },
  { id: "notes", name: "Notes", icon: "M5 3.500h14v11.500L13.500 20.500H5zM19 15h-5.500v5.500M8.500 8h7M8.500 12h4" },
] as const;
/** Places is a page of its own. The others are parts of the trip page. */
export type Tab = (typeof TABS)[number]["id"];

/** The bar at the bottom of a phone. */
export function Tabs({ tab }: { tab: Tab }) {
  return (
    <nav className="tabs" aria-label="Sections">
      {TABS.map((t) => {
        const inside = (
          <>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={t.icon} /></svg>
            {t.name}
          </>
        );
        const props = {
          "aria-current": t.id === tab ? ("page" as const) : undefined,
          onClick: () => {
            if (t.id === tab) scrollTo({ top: 0, behavior: "smooth" });
          },
        };
        if (t.id === "places") return <Link key={t.id} href="/places" scroll={tab !== "places"} {...props}>{inside}</Link>;
        // From the places page these lead back to the trip page
        return tab === "places" ? <Link key={t.id} href={`/#${t.id}`} {...props}>{inside}</Link> : <a key={t.id} href={`#${t.id}`} {...props}>{inside}</a>;
      })}
    </nav>
  );
}
