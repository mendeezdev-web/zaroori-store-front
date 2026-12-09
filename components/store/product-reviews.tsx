"use client";

import { useState, type FormEvent } from "react";
import { Star } from "lucide-react";

type Review = { name: string; rating: number; body: string | null; on: string };

export function Stars({ rating, label }: { rating: number; label?: string }) {
  return (
    <span role="img" aria-label={label ?? `${rating} out of 5 stars`} className="inline-flex gap-0.5 align-middle">
      {[1, 2, 3, 4, 5].map((n) => (
        <Star key={n} aria-hidden className={`size-4 ${n <= Math.round(rating) ? "fill-brand-ink text-brand-ink" : "text-brand-ink/25"}`} />
      ))}
    </span>
  );
}

const input = "h-11 rounded-full border border-brand-ink/10 bg-white px-4 outline-none focus:border-brand-ink";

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
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 id="reviews-title" className="font-serif text-3xl tracking-tight">Reviews</h2>
          <p className="mt-2 text-sm text-brand-ink/65">
            {count > 0 ? (
              <>
                <Stars rating={average} label={`${average.toFixed(1)} out of 5 stars`} /> <span className="ml-1">{average.toFixed(1)} from {count} {count === 1 ? "buyer" : "buyers"}</span>
              </>
            ) : (
              "No reviews yet."
            )}
          </p>
        </div>
        {!open && !sent && (
          <button type="button" className="h-11 rounded-full border border-brand-ink/15 bg-white px-5 text-sm font-medium" onClick={() => setOpen(true)}>
            Write a review
          </button>
        )}
      </div>

      {sent && <p role="status" className="mt-4 rounded-2xl bg-white px-4 py-3 text-sm ring-1 ring-brand-ink/10">Thank you. Your review will show here once we have read it.</p>}

      {open && (
        <form className="mt-6 grid max-w-lg gap-4 rounded-[1.25rem] bg-white p-6 text-sm ring-1 ring-brand-ink/10" onSubmit={submit}>
          <p className="text-brand-ink/65">Reviews are from people who bought this product. Enter the order it was in so we can check.</p>
          <fieldset>
            <legend className="font-medium">Your rating</legend>
            <div className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="cursor-pointer">
                  <input type="radio" name="rating" value={n} checked={rating === n} onChange={() => setRating(n)} className="peer sr-only" />
                  <Star aria-hidden className={`size-8 rounded peer-focus-visible:outline-2 peer-focus-visible:outline-brand-ink ${n <= rating ? "fill-brand-ink text-brand-ink" : "text-brand-ink/30"}`} />
                  <span className="sr-only">{n} {n === 1 ? "star" : "stars"}</span>
                </label>
              ))}
            </div>
          </fieldset>
          <label className="grid gap-1.5 font-medium">Your name<input name="name" required maxLength={60} autoComplete="given-name" className={`${input} font-normal`} /></label>
          <label className="grid gap-1.5 font-medium">
            <span>Your review <span className="font-normal text-brand-ink/50">(optional)</span></span>
            <textarea name="body" rows={4} maxLength={1000} className="rounded-2xl border border-brand-ink/10 bg-white px-4 py-3 font-normal outline-none focus:border-brand-ink" />
          </label>
          <div className="grid gap-4 sm:grid-cols-2">
            <label className="grid gap-1.5 font-medium">Order number<input name="number" required autoComplete="off" className={`${input} font-normal`} /></label>
            <label className="grid gap-1.5 font-medium">Phone on the order<input name="phone" required inputMode="tel" autoComplete="tel" className={`${input} font-normal`} /></label>
          </div>
          {error && <p role="alert" className="text-destructive">{error}</p>}
          <div className="flex gap-2">
            <button type="submit" disabled={pending} className="h-11 rounded-full bg-brand-ink px-6 font-medium text-white disabled:opacity-60">{pending ? "Sending…" : "Send review"}</button>
            <button type="button" className="h-11 rounded-full border border-brand-ink/15 px-6 font-medium" onClick={() => setOpen(false)}>Cancel</button>
          </div>
        </form>
      )}

      {reviews.length > 0 && (
        <ul className="mt-8 grid gap-4 md:grid-cols-2">
          {reviews.map((review, index) => (
            <li key={index} className="rounded-[1.25rem] bg-white p-5 ring-1 ring-brand-ink/10">
              <Stars rating={review.rating} />
              {review.body && <p className="mt-3 text-sm leading-relaxed whitespace-pre-line">{review.body}</p>}
              <p className="mt-3 text-xs text-brand-ink/55">{review.name} · {review.on}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
