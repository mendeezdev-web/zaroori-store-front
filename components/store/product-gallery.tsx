"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { cn } from "@/lib/utils";

const arrow = "absolute top-1/2 grid size-10 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-brand-ink shadow-soft ring-1 ring-brand-ink/8 backdrop-blur-sm transition outline-none hover:bg-white focus-visible:ring-3 focus-visible:ring-ring/30 md:opacity-0 md:group-hover/gallery:opacity-100 md:focus-visible:opacity-100";

/** The main photo with the extra ones beside it (under it on a phone). Picking a small photo shows it large. */
export function ProductGallery({ name, photos, sale, badge }: { name: string; photos: string[]; sale: boolean; badge?: string }) {
  const [index, setIndex] = useState(0);
  const at = Math.min(index, photos.length - 1);
  const current = photos[at];
  const step = (by: number) => setIndex((at + by + photos.length) % photos.length);
  return (
    <div className="flex flex-col gap-3 md:flex-row-reverse">
      <div className="group/gallery relative aspect-[4/5] flex-1 overflow-hidden rounded-[1.75rem] bg-[#f3efe6] ring-1 ring-brand-ink/5">
        {sale && <span className="absolute top-4 left-4 z-10 rounded-full bg-brand-yellow px-2.5 py-1 text-[11px] leading-none font-semibold tracking-wide text-brand-ink uppercase">{badge ?? "Sale"}</span>}
        {/* Signed store photo. next/image would need a remote pattern for every Supabase host. */}
        <img key={current} src={current} alt={`${name}, photo ${at + 1} of ${photos.length}`} className="absolute inset-0 size-full animate-in object-cover duration-300 fade-in-0" />
        <button type="button" aria-label="Previous photo" className={cn(arrow, "left-3")} onClick={() => step(-1)}>
          <ChevronLeft className="size-5" />
        </button>
        <button type="button" aria-label="Next photo" className={cn(arrow, "right-3")} onClick={() => step(1)}>
          <ChevronRight className="size-5" />
        </button>
        <span className="absolute right-4 bottom-4 rounded-full bg-brand-ink/60 px-2.5 py-1 text-[11px] font-medium text-white tabular-nums backdrop-blur-sm">{at + 1} / {photos.length}</span>
      </div>
      <ul className="scroll-row flex gap-2 overflow-x-auto p-0.5 md:max-h-[40rem] md:w-[4.75rem] md:flex-col md:overflow-x-visible md:overflow-y-auto">
        {photos.map((photo, i) => (
          <li key={photo} className="shrink-0">
            <button
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === at ? "true" : undefined}
              onClick={() => setIndex(i)}
              className={cn("block size-[4.5rem] overflow-hidden rounded-2xl bg-[#f3efe6] ring-2 ring-offset-2 ring-offset-brand-paper transition outline-none focus-visible:ring-brand-ink/60", i === at ? "ring-brand-ink" : "opacity-75 ring-transparent hover:opacity-100")}
            >
              <img src={photo} alt="" className="size-full object-cover" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
