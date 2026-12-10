import type { ReactNode } from "react";

import { PageIntro } from "@/components/store/page-intro";
import { PlainText } from "@/components/store/plain-text";

/** One narrow reading column: the heading, a hairline, then the text. */
export function ReadingPage({ eyebrow, title, lede, children }: { eyebrow: string; title: string; lede?: string; children: ReactNode }) {
  return (
    <div className="store-wrap py-10 md:py-16">
      <div className="mx-auto max-w-2xl">
        <PageIntro eyebrow={eyebrow} title={title} lede={lede} />
        <div className="mt-8 border-t border-brand-ink/10 pt-8 md:mt-12 md:pt-12">{children}</div>
      </div>
    </div>
  );
}

/** A policy page whose wording the store owner wrote in the dashboard. */
export function PolicyPage({ title, body }: { title: string; body: string }) {
  return (
    <ReadingPage eyebrow="Policy" title={title}>
      <PlainText body={body} />
    </ReadingPage>
  );
}
