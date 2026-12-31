"use client";

import { useShared } from "@/lib/sync";

/** Says when a change made here has not reached the others yet. */
export function SyncNote() {
  const { access, waiting } = useShared();
  if (access === "locked") return <p className="sync-note">Changes stay on this device until you enter the trip passcode in <a href="#costs">Costs</a>.</p>;
  if (access === "setup") return <p className="sync-note">Changes stay on this device until a trip passcode is set up.</p>;
  if (waiting && !navigator.onLine) return <p className="sync-note" role="status">Saved on this device. It will reach the others when there is a signal.</p>;
  return null;
}
