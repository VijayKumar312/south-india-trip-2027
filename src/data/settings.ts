/**
 * What the group shares besides expenses. Each choice has its own key, so two phones changing
 * different things never overwrite each other:
 *   plan, start, nights.<plan>.<stop>, done.<task>, budget.<field>, km.<plan>
 */
export type SettingValue = string | number | boolean;
export type Settings = Record<string, SettingValue>;
/** Null takes a setting away, which brings back the suggested value. */
export type Changes = Record<string, SettingValue | null>;

const NAME = "[a-zA-Z0-9-]{1,40}";
const RULES: [RegExp, (v: unknown) => boolean][] = [
  [/^plan$/, (v) => typeof v === "string" && new RegExp(`^${NAME}$`).test(v)],
  [/^start$/, (v) => typeof v === "string" && /^(20\d\d-\d\d-\d\d)?$/.test(v)],
  [new RegExp(`^nights\\.${NAME}\\.${NAME}$`), (v) => Number.isInteger(v) && (v as number) >= 0 && (v as number) <= 5],
  [new RegExp(`^done\\.${NAME}$`), (v) => typeof v === "boolean"],
  [new RegExp(`^(budget|km)\\.${NAME}$`), (v) => typeof v === "number" && v >= 0 && v <= 1e7],
];
const allowed = (key: string, value: unknown) => {
  const rule = RULES.find(([k]) => k.test(key));
  return !!rule && (value === null || rule[1](value));
};

/** Returns the changes, or null if any of them is not usable. */
export function parseChanges(v: unknown): Changes | null {
  if (v === undefined) return {};
  if (typeof v !== "object" || v === null || Array.isArray(v)) return null;
  const all = Object.entries(v);
  return all.length <= 300 && all.every(([k, x]) => allowed(k, x)) ? (v as Changes) : null;
}
