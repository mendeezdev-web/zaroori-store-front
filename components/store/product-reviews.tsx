"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, MessageSquareText, PenLine, Star } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { cn } from "@/lib/utils";

type Review = { name: string; rating: number; body: string | null; on: string };

export function Stars({ rating, label, className }: { rating: number; label?: string; className?: string }) {
  return (
    <span role="img" aria-label={label ?? `${rating} out of 5 stars`} className="inline-flex gap-0.5 align-middle">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden className={cn("size-4", className, n <= Math.round(rating) ? "fill-brand-ink text-brand-ink" : "text-brand-ink/20")} />
      ))}
    </span>
  );
}

const input = cn(fieldClass, "font-normal");
const label = "grid gap-1.5 font-medium";

export function ProductReviews({ code, average, count, reviews }: { code: string; average: number; count: number; reviews: Review[] }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [sent, setSent] = useState(false);

  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (rating < 1) return setError("Pick 1 to 5 stars.");
    const data = new FormData(e.currentTarget);
    setPending(true);
    setError(null);
    fetch("/api/store/reviews", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ code, rating, name: data.get("name"), body: data.get("body"), number: data.get("number"), phone: data.get("phone") }),
    })
      .then(async (res) => {
        const body = (await res.json().catch(() => null)) as { error?: string } | null;
        if (!res.ok) throw new Error(body?.error || "Could not save the review. Try again.");
        setSent(true);
        setOpen(false);
      })
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "Could not save the review. Try again."))
      .finally(() => setPending(false));
  };

  return (
    <section className="mt-20" aria-labelledby="reviews-title">
      <h2 id="reviews-title" className="font-serif text-3xl tracking-tight md:text-4xl">Reviews</h2>

      <div className="panel mt-6 flex flex-wrap items-center justify-between gap-x-8 gap-y-5 p-5 sm:p-7">
        {count > 0 ? (
          <div className="flex items-center gap-5">
            <span aria-hidden className="font-serif text-5xl leading-none tracking-tight tabular-nums sm:text-6xl">{average.toFixed(1)}</span>
            <p className="grid gap-1.5 text-sm text-brand-ink/65">
              <Stars rating={average} label={`${average.toFixed(1)} out of 5 stars`} className="size-5" />
              <span>{average.toFixed(1)} from {count} {count === 1 ? "buyer" : "buyers"}</span>
            </p>
          </div>
        ) : (
          <div className="flex items-center gap-4">
            <span aria-hidden className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-ink/5">
              <MessageSquareText className="size-5 text-brand-ink/60" />
            </span>
            <p className="text-sm text-brand-ink/65">No reviews yet.</p>
          </div>
        )}
        {!open && !sent && (
          <button type="button" className={buttonVariants({ variant: "outline", size: "default" })} onClick={() => setOpen(true)}>
            <PenLine aria-hidden />
            Write a review
          </button>
        )}
      </div>

      {sent && (
        <p role="status" className="panel mt-4 flex items-start gap-3 rounded-2xl px-4 py-3.5 text-sm">
          <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-success" />
          <span>Thank you. Your review will show here once we have read it.</span>
        </p>
      )}

      {open && (
        <form className="panel mt-4 grid max-w-xl gap-5 p-5 text-sm sm:p-7" onSubmit={submit}>
          <p className="leading-relaxed text-brand-ink/65">Reviews are from people who bought this product. Enter the order it was in so we can check.</p>
          <fieldset>
            <legend className="font-medium">Your rating</legend>
            <div className="mt-2 -ms-1.5 flex">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="group cursor-pointer p-1.5">
                  <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="peer sr-only" />
                  <Star aria-hidden className={cn("size-8 rounded transition-transform group-hover:scale-110 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-brand-ink", n <= rating ? "fill-brand-ink text-brand-ink" : "text-brand-ink/25 group-hover:text-brand-ink/50")} />
                  <span className="sr-only">{n} {n === 1 ? "star" : "stars"}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className={label}>Your name<input name="name" required maxLength={60} autoComplete="given-name" className={input} /></label>
          <label className={label}>
            <span>Your review <span className="font-normal text-muted-foreground">(optional)</span></span>
            <textarea name="body" rows={4} maxLength={1000} className={cn(input, "h-auto py-3 leading-relaxed")} />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className={label}>Order number<input name="number" required autoComplete="off" className={input} /></label>
            <label className={label}>Phone on the order<input name="phone" required inputMode="tel" autoComplete="tel" className={input} /></label>
          </div>
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <div className="flex flex-wrap gap-2">
            <button type="submit" disabled={pending} className={cn(buttonVariants({ variant: "default", size: "default" }), "px-6")}>{pending ? "Sending…" : "Send review"}</button>
            <button type="button" className={cn(buttonVariants({ variant: "outline", size: "default" }), "px-6")} onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      )}

      {reviews.length > 0 && (
        <ul className="mt-6 grid gap-4 md:grid-cols-2 min-[1600px]:grid-cols-3">
          {reviews.map((review, index) => (
            <li key={index} className="panel flex flex-col p-5 sm:p-6">
              <Stars rating={review.rating} />
              {review.body && <p className="mt-3 text-sm leading-relaxed whitespace-pre-line text-brand-ink/80">{review.body}</p>}
              <p className="mt-auto flex items-center gap-2.5 pt-4 text-xs text-brand-ink/55">
                <span aria-hidden className="grid size-7 shrink-0 place-items-center rounded-full bg-brand-ink/6 text-[11px] font-medium text-brand-ink uppercase">{review.name.trim().charAt(0)}</span>
                <span className="min-w-0"><span className="font-medium text-brand-ink">{review.name}</span> · {review.on}</span>
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
