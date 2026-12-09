import { PlainText } from "@/components/store/plain-text";

/** A policy page whose wording the store owner wrote in the dashboard. */
export function PolicyPage({ title, body }: { title: string; body: string }) {
  return (
    <div className="store-wrap py-12 md:py-16">
      <header className="max-w-2xl">
        <p className="text-[11px] font-medium tracking-[0.18em] text-brand-ink/45 uppercase">Policy</p>
        <h1 className="mt-3 font-serif text-5xl leading-[1.02] tracking-tight md:text-6xl">{title}</h1>
      </header>
      <div className="mt-12">
        <PlainText body={body} />
      </div>
    </div>
  );
}
