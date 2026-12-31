"use client";

import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { useShared } from "@/lib/sync";
import { usePlan } from "@/lib/trip";
import { ExpenseForm, NotReady } from "./Costs";

const TOAST_MS = 4000;

/** The button that floats over every screen, and the expense form it opens. */
export function AddExpense() {
  const { plan } = usePlan();
  const { access } = useShared();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState("");
  const sheet = useRef<HTMLDialogElement>(null);

  const show = () => {
    // Everything happens inside the tap, or iPhones do not bring up the keyboard
    flushSync(() => {
      setSaved("");
      setOpen(true);
    });
    sheet.current?.showModal();
    sheet.current?.querySelector("input")?.focus();
  };

  useEffect(() => {
    if (!saved) return;
    const timer = setTimeout(() => setSaved(""), TOAST_MS);
    return () => clearTimeout(timer);
  }, [saved]);

  // Keep the form above the on-screen keyboard
  useEffect(() => {
    const view = window.visualViewport, el = sheet.current;
    if (!open || !view || !el) return;
    const lift = () => el.style.setProperty("--keys", `${Math.max(0, Math.round(innerHeight - view.height - view.offsetTop))}px`);
    lift();
    view.addEventListener("resize", lift);
    view.addEventListener("scroll", lift);
    return () => {
      view.removeEventListener("resize", lift);
      view.removeEventListener("scroll", lift);
    };
  }, [open]);

  return (
    <>
      <button type="button" className="btn add" onClick={show}>
        <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="2.75" strokeLinecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14" /></svg>
        <span>Add expense</span>
      </button>
      <dialog
        ref={sheet} className="sheet" aria-labelledby="add-h" onClose={() => setOpen(false)}
        onClick={(e) => { if (e.target === e.currentTarget && !e.currentTarget.querySelector<HTMLInputElement>("input")?.value) e.currentTarget.close(); }}
      >
        {open && (
          <>
            <h2 id="add-h">Add an expense</h2>
            {access === "ready" ? (
              <ExpenseForm
                editing={null} houseboat={plan.stops.some((s) => s.houseboat)}
                onDone={(what) => {
                  sheet.current?.close();
                  if (what) setSaved(navigator.onLine ? `Added ${what}.` : `Added ${what}. It will upload when there is a signal.`);
                }}
              />
            ) : <NotReady />}
            <button type="button" className="textbtn sheet-close" onClick={() => sheet.current?.close()}>Close</button>
          </>
        )}
      </dialog>
      <p className="toast" role="status">{saved}</p>
    </>
  );
}
