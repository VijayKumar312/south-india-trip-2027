import type { Fact } from "@/data/facts";

/** Rows for a .place-table. The ones we do before the trip are marked. */
export function Facts({ facts }: { facts: Fact[] }) {
  return facts.map((f) => (
    <div key={f.label}>
      <dt>{f.label}</dt>
      <dd>
        {f.ahead && <b className="fact-ahead">Before we leave home</b>}
        {f.text}
        {f.link && <a href={f.link.href} target="_blank" rel="noreferrer">{f.link.label}</a>}
      </dd>
    </div>
  ));
}

export const FactsNote = () => <p className="facts-note">We looked up hours, prices and permits on 1 January 2027. They can change, so we check the ones that matter the day before.</p>;
