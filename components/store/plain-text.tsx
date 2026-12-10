import { textBlocks } from "@/lib/store/content";
import { cn } from "@/lib/utils";

/** Reading type for a column of paragraphs. */
export const PROSE = "flex max-w-2xl flex-col gap-5 text-[15px] leading-7 text-brand-ink/75 md:gap-6 md:text-base md:leading-8";

/** Text written in the dashboard. Shown as written: no HTML is read from it. */
export function PlainText({ body, className }: { body: string; className?: string }) {
  return (
    <div className={cn(PROSE, className)}>
      {textBlocks(body).map((block, index) =>
        block.kind === "heading" ? (
          <h2
            key={index}
            className="mt-4 border-t border-brand-ink/10 pt-8 font-serif text-2xl leading-tight tracking-tight text-balance text-brand-ink first:mt-0 first:border-t-0 first:pt-0 md:mt-6 md:pt-10 md:text-3xl"
          >
            {block.text}
          </h2>
        ) : (
          <p key={index} className="whitespace-pre-line">{block.text}</p>
        ),
      )}
    </div>
  );
}
