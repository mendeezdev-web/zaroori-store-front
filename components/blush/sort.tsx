"use client";

import { useRouter } from "next/navigation";
import { ChevronDown } from "lucide-react";

const OPTIONS = [
  { id: "", label: "Featured" },
  { id: "newest", label: "Newest" },
  { id: "price-asc", label: "Price: low to high" },
  { id: "price-desc", label: "Price: high to low" },
  { id: "name", label: "Name: A to Z" },
] as const;

/** The shop's sort menu. Changing it reloads the list with the other filters kept and back on page one. */
export function BlushSort({ current, value }: { current: Record<string, string>; value: string }) {
  const router = useRouter();
  return (
    <label className="relative inline-flex items-center">
      <span className="sr-only">Sort by</span>
      <select
        value={value}
        onChange={(event) => {
          const params = new URLSearchParams(current);
          params.delete("page");
          if (event.target.value) params.set("sort", event.target.value);
          else params.delete("sort");
          const query = params.toString();
          router.push(query ? `/shop?${query}` : "/shop");
        }}
        className="h-10 cursor-pointer appearance-none rounded-full border-0 bg-white pr-10 pl-4 text-[13px] font-extrabold text-brand-ink shadow-[inset_0_0_0_1.5px_rgb(255_95_162/0.35)] outline-none transition-shadow hover:shadow-[inset_0_0_0_1.5px_var(--color-brand-yellow)] focus-visible:ring-3 focus-visible:ring-ring/30"
      >
        {OPTIONS.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
      </select>
      <ChevronDown aria-hidden className="pointer-events-none absolute right-3.5 size-4 text-bl-berry" />
    </label>
  );
}
