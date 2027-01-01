"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import photos from "@/data/photos.json";

type Photo = { src: string; w: number; h: number; alt: string; by: string; lic: string; page: string };
/** The photos of each stop, by its id. */
export const PHOTOS = photos as Record<string, Photo[]>;

export function Viewer({ photos: list, start, title, onClose }: { photos: Photo[]; start: number; title: string; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [i, setI] = useState(start);
  const step = (d: number) => setI((v) => (v + d + list.length) % list.length);
  useEffect(() => {
    const d = ref.current;
    d?.showModal();
    document.documentElement.style.overflow = "hidden";
    return () => {
      document.documentElement.style.overflow = "";
      d?.close();
    };
  }, []);
  const p = list[i];
  return (
    <dialog
      ref={ref}
      className="viewer"
      aria-label={`Photos of ${title}`}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onKeyDown={(e) => { if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1); }}
    >
      <Image key={p.src} src={p.src} alt={p.alt} fill sizes="100vw" />
      <div className="viewer-bar">
        <p>{p.alt}. <a href={p.page} target="_blank" rel="noreferrer">Photo: {p.by}, {p.lic}</a></p>
        {list.length > 1 && <button type="button" className="btn ghost" onClick={() => step(1)}>Next photo</button>}
        <button type="button" className="btn" onClick={onClose}>Close</button>
      </div>
    </dialog>
  );
}

