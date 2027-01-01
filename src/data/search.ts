import { nameOf, type Choices, type Expense } from "./expense-items";
import type { TripNote } from "./notes";

export const COSTS_PAGE = 10;
export const HISTORY_PAGE = 20;
export const NOTES_PAGE = 10;
export type Page<T> = { rows: T[]; /** Matches on every page. */ total: number; page: number; pages: number };
export type ExpensePage = Page<Expense> & { amount: number };

/** What to look for. Every word has to match somewhere. "₹5,000" is looked up as 5000. */
export const wordsIn = (q: string) => q.toLowerCase().slice(0, 100).replace(/₹/g, " ").replace(/(\d),(?=\d)/g, "$1").split(/[\s,]+/).filter(Boolean).slice(0, 8);

export const pageOf = (wanted: number, total: number, size: number) => {
  const pages = Math.max(1, Math.ceil(total / size));
  return { pages, page: Math.min(Math.max(1, Math.trunc(wanted) || 1), pages) };
};

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

/** True if every word is somewhere in the text. */
export const hasWords = (text: string, words: string[]) => {
  const plain = text.toLowerCase().replace(/(\d),(?=\d)/g, "$1");
  return words.every((w) => plain.includes(w));
};

/** The same search as the server's, on this phone's own copy. Used without a signal, and for changes not sent yet. */
function findHere<T>(all: T[], textOf: (row: T) => string, q: string, wanted: number, size: number): Page<T> & { found: T[] } {
  const words = wordsIn(q);
  const found = all.filter((row) => hasWords(textOf(row), words));
  const { page, pages } = pageOf(wanted, found.length, size);
  return { rows: found.slice((page - 1) * size, page * size), total: found.length, page, pages, found };
}

export function searchHere(expenses: Expense[], choices: Choices, q: string, wanted: number): ExpensePage {
  const text = (e: Expense) => {
    const [y, m, d] = e.date.split("-");
    return [nameOf(choices.items, e.item), nameOf(choices.methods, e.method ?? ""), e.paidBy, e.note, e.amount.toFixed(2), `${+d} ${MONTHS[+m - 1]} ${y}`, e.date].join(" ");
  };
  const { found, ...page } = findHere(expenses, text, q, wanted, COSTS_PAGE);
  return { ...page, amount: found.reduce((a, e) => a + e.amount, 0) };
}

const india = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", day: "numeric", month: "long", year: "numeric" });
export function searchNotesHere(notes: TripNote[], q: string, wanted: number): Page<TripNote> {
  const { rows, total, page, pages } = findHere(notes, (n) => [n.body, n.by, n.on, india.format(new Date(n.at))].join(" "), q, wanted, NOTES_PAGE);
  return { rows, total, page, pages };
}
