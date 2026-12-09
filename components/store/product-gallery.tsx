"use client";

import { useState } from "react";

/** The main photo with the extra ones under it. Picking a small photo shows it large. */
export function ProductGallery({ name, photos, sale }: { name: string; photos: string[]; sale: boolean }) {
  const [index, setIndex] = useState(0);
  const current = photos[Math.min(index, photos.length - 1)];
  return (
    <div>
      <div className="relative aspect-[4/5] overflow-hidden rounded-[1.6rem] bg-[#f3efe6]">
        {sale && <span className="absolute top-3 left-3 z-10 rounded-full bg-brand-yellow px-2 py-0.5 text-[10px] font-semibold tracking-wide uppercase">Sale</span>}
        {/* Signed store photo. next/image would need a remote pattern for every Supabase host. */}
        <img src={current} alt={`${name}, photo ${index + 1} of ${photos.length}`} className="absolute inset-0 size-full object-cover" />
      </div>
      <ul className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {photos.map((photo, i) => (
          <li key={photo} className="shrink-0">
            <button
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === index ? "true" : undefined}
              onClick={() => setIndex(i)}
              className={`block size-16 overflow-hidden rounded-xl ring-2 ${i === index ? "ring-brand-ink" : "ring-transparent hover:ring-brand-ink/30"}`}
            >
              <img src={photo} alt="" className="size-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
