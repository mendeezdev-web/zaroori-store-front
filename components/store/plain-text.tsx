import { textBlocks } from "@/lib/store/content";

/** Text written in the dashboard. Shown as written: no HTML is read from it. */
export function PlainText({ body }: { body: string }) {
  return (
    <div className="grid max-w-3xl gap-5 text-sm leading-relaxed text-brand-ink/70">
      {textBlocks(body).map((block, index) =>
        block.kind === "heading" ? (
          <h2 key={index} className="mt-4 font-serif text-2xl tracking-tight text-brand-ink">{block.text}</h2>
        ) : (
          <p key={index} className="whitespace-pre-line">{block.text}</p>
        ),
      )}
    </div>
  );
}
