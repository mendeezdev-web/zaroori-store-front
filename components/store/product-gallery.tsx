"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

import { Photo } from "@/components/store/photo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

const arrow = "absolute top-1/2 -translate-y-1/2 shadow-soft md:opacity-0 md:group-hover/gallery:opacity-100 md:focus-visible:opacity-100";

/** The main photo with the extra ones beside it (under it on a phone). Picking a small photo shows it large. */
export function ProductGallery({ name, photos, sale, badge, note }: { name: string; photos: string[]; sale: boolean; badge?: string; /** A dark label in the corner, such as "#5 this month". */ note?: string }) {
  const [index, setIndex] = useState(0);
  const at = Math.min(index, photos.length - 1);
  const current = photos[at];
  const step = (by: number) => setIndex((at + by + photos.length) % photos.length);
  return (
    <div className="flex flex-col gap-3 md:flex-row-reverse">
      <Card className="group/gallery relative aspect-square flex-1 overflow-hidden p-5 ring-brand-ink/10 md:p-7">
        <span className="absolute top-4 left-4 z-10 flex flex-col items-start gap-1.5">
          {note && <Badge variant="ink" className="h-6 px-2.5">{note}</Badge>}
          {sale && <Badge variant="sale" className="h-6 px-2.5">{badge ?? "Sale"}</Badge>}
        </span>
        <span className="relative block size-full">
          <Photo key={current} src={current} alt={`${name}, photo ${at + 1} of ${photos.length}`} sizes="(min-width: 768px) 50vw, 100vw" eager className="animate-in object-contain duration-300 fade-in-0" />
        </span>
        <Button type="button" variant="outline" size="icon" aria-label="Previous photo" className={cn(arrow, "left-3")} onClick={() => step(-1)}>
          <ChevronLeft className="size-5" />
        </Button>
        <Button type="button" variant="outline" size="icon" aria-label="Next photo" className={cn(arrow, "right-3")} onClick={() => step(1)}>
          <ChevronRight className="size-5" />
        </Button>
        <Badge className="absolute right-4 bottom-4 bg-brand-ink/60 tabular-nums backdrop-blur-sm">{at + 1} / {photos.length}</Badge>
      </Card>
      <ul className="scroll-row flex gap-2 overflow-x-auto p-0.5 md:max-h-[40rem] md:w-[4.75rem] md:flex-col md:overflow-x-visible md:overflow-y-auto">
        {photos.map((photo, i) => (
          <li key={photo} className="shrink-0">
            <button
              type="button"
              aria-label={`Show photo ${i + 1}`}
              aria-current={i === at ? "true" : undefined}
              onClick={() => setIndex(i)}
              className={cn("block size-[4.5rem] overflow-hidden rounded-xl border bg-white p-1 transition outline-none focus-visible:ring-3 focus-visible:ring-ring/30", i === at ? "border-2 border-brand-ink" : "border-brand-ink/10 hover:border-brand-ink/40")}
            >
              <span className="relative block size-full">
                <Photo src={photo} alt="" sizes="72px" className="object-cover" />
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
