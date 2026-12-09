"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import useEmblaCarousel, { type UseEmblaCarouselType } from "embla-carousel-react";
import { ArrowLeft, ArrowRight } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type CarouselApi = UseEmblaCarouselType[1];

type CarouselProps = {
  opts?: Parameters<typeof useEmblaCarousel>[0];
  setApi?: (api: CarouselApi) => void;
};

type CarouselContextValue = {
  carouselRef: ReturnType<typeof useEmblaCarousel>[0];
  api: CarouselApi;
  scrollPrev: () => void;
  scrollNext: () => void;
  canScrollPrev: boolean;
  canScrollNext: boolean;
};

const CarouselContext = createContext<CarouselContextValue | null>(null);

function useCarousel() {
  const value = useContext(CarouselContext);
  if (!value) throw new Error("Carousel controls must sit inside Carousel.");
  return value;
}

export function Carousel({
  opts,
  setApi,
  className,
  children,
  ...props
}: React.ComponentProps<"div"> & CarouselProps) {
  const [carouselRef, api] = useEmblaCarousel({ ...opts, axis: "x" });
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  const onSelect = useCallback((next: CarouselApi) => {
    if (!next) return;
    setCanScrollPrev(next.canScrollPrev());
    setCanScrollNext(next.canScrollNext());
  }, []);

  const scrollPrev = useCallback(() => api?.scrollPrev(), [api]);
  const scrollNext = useCallback(() => api?.scrollNext(), [api]);

  useEffect(() => {
    if (api && setApi) setApi(api);
  }, [api, setApi]);

  useEffect(() => {
    if (!api) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- reads the slider once it exists, to set the arrow buttons
    onSelect(api);
    api.on("reInit", onSelect);
    api.on("select", onSelect);
    return () => {
      api.off("select", onSelect);
    };
  }, [api, onSelect]);

  return (
    <CarouselContext.Provider value={{ carouselRef, api, scrollPrev, scrollNext, canScrollPrev, canScrollNext }}>
      <div
        onKeyDown={(event) => {
          if (event.key === "ArrowLeft") {
            event.preventDefault();
            scrollPrev();
          } else if (event.key === "ArrowRight") {
            event.preventDefault();
            scrollNext();
          }
        }}
        className={className}
        role="region"
        aria-roledescription="carousel"
        tabIndex={0}
        {...props}
      >
        {children}
      </div>
    </CarouselContext.Provider>
  );
}

export function CarouselContent({ className, ...props }: React.ComponentProps<"div">) {
  const { carouselRef } = useCarousel();
  return (
    <div ref={carouselRef} className="overflow-hidden">
      <div className={cn("flex", className)} {...props} />
    </div>
  );
}

export function CarouselItem({ className, ...props }: React.ComponentProps<"div">) {
  return <div role="group" aria-roledescription="slide" className={cn("min-w-0 shrink-0 grow-0", className)} {...props} />;
}

export function CarouselPrevious({ className, ...props }: React.ComponentProps<typeof Button>) {
  const { scrollPrev, canScrollPrev } = useCarousel();
  return (
    <Button type="button" variant="outline" size="icon" className={className} disabled={!canScrollPrev} onClick={scrollPrev} aria-label="Previous" {...props}>
      <ArrowLeft className="size-4" />
    </Button>
  );
}

export function CarouselNext({ className, ...props }: React.ComponentProps<typeof Button>) {
  const { scrollNext, canScrollNext } = useCarousel();
  return (
    <Button type="button" variant="outline" size="icon" className={className} disabled={!canScrollNext} onClick={scrollNext} aria-label="Next" {...props}>
      <ArrowRight className="size-4" />
    </Button>
  );
}

export function CarouselDots({ className }: { className?: string }) {
  const { api } = useCarousel();
  const [selected, setSelected] = useState(0);
  const [snaps, setSnaps] = useState(0);

  useEffect(() => {
    if (!api) return;
    const update = () => {
      setSnaps(api.scrollSnapList().length);
      setSelected(api.selectedScrollSnap());
    };
    update();
    api.on("select", update);
    api.on("reInit", update);
    return () => {
      api.off("select", update);
    };
  }, [api]);

  if (snaps < 2) return null;
  return (
    <div className={cn("flex items-center gap-2", className)}>
      {Array.from({ length: snaps }, (_, index) => (
        <button
          key={index}
          type="button"
          aria-label={`Go to slide ${index + 1}`}
          aria-current={index === selected ? "true" : undefined}
          className={cn("h-2 rounded-full", index === selected ? "w-6 bg-brand-ink" : "w-2 bg-brand-ink/25")}
          onClick={() => api?.scrollTo(index)}
        />
      ))}
    </div>
  );
}

/** Advances the slider. Stops for people who asked the browser for less motion, and while a finger is down. */
export function CarouselAutoplay({ ms = 6000 }: { ms?: number }) {
  const { api } = useCarousel();

  useEffect(() => {
    if (!api) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer = 0;
    const start = () => {
      window.clearInterval(timer);
      timer = window.setInterval(() => api.scrollNext(), ms);
    };
    const stop = () => window.clearInterval(timer);
    start();
    api.on("pointerDown", stop);
    api.on("pointerUp", start);
    return () => {
      stop();
      api.off("pointerDown", stop);
      api.off("pointerUp", start);
    };
  }, [api, ms]);

  return null;
}
