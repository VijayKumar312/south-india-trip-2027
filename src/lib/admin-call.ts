"use client";

import { useCallback, useEffect, useState } from "react";
import type { Page } from "@/data/search";
import { deviceHeaders } from "@/lib/device";

/** Asks the admin side of the server for something. Never throws. */
export async function call(url: string, method = "GET", body?: unknown) {
  try {
    const res = await fetch(url, { method, headers: { "Content-Type": "application/json", ...(await deviceHeaders()) }, body: body === undefined ? undefined : JSON.stringify(body) });
    return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
  } catch {
    return { ok: false, status: 0, data: {} };
  }
}

/** One page of a list the server searches. `changed` is new after every change here, which is when it is asked for again. */
export function useAdminPage<T>(url: string, changed: unknown) {
  const [q, setQ] = useState("");
  const [wanted, setWanted] = useState(1);
  const [found, setFound] = useState<(Page<T> & { q: string }) | null>(null);
  const [failed, setFailed] = useState(false);
  const search = useCallback((text: string) => {
    setQ(text);
    setWanted(1);
  }, []);
  useEffect(() => {
    let current = true;
    void call(`${url}?${new URLSearchParams({ q, page: String(wanted) })}`).then((r) => {
      if (!current) return;
      setFailed(!r.ok);
      if (r.ok) setFound({ ...r.data, q });
    });
    return () => {
      current = false;
    };
  }, [url, q, wanted, changed]);
  // The last answer stays on screen while the next search is on its way
  return { q, found, failed, searching: !failed && found !== null && found.q !== q, search, setWanted };
}
