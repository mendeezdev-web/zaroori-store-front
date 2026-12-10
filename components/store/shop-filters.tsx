"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Search, SlidersHorizontal, X } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import type { StoreCategory } from "@/lib/server/store-catalog";

const SORTS = [
  { id: "name", label: "Name" },
  { id: "price-asc", label: "Price, low to high" },
  { id: "price-desc", label: "Price, high to low" },
] as const;

export type ShopFilterValues = {
  q: string;
  categories: string[];
  sort: string;
  min: string;
  max: string;
  inStock: boolean;
};

function hrefFor(values: ShopFilterValues): string {
  const params = new URLSearchParams();
  if (values.q.trim()) params.set("q", values.q.trim());
  if (values.categories.length) params.set("category", values.categories.join(","));
  if (values.sort !== "name") params.set("sort", values.sort);
  if (values.min.trim()) params.set("min", values.min.trim());
  if (values.max.trim()) params.set("max", values.max.trim());
  if (values.inStock) params.set("stock", "1");
  const query = params.toString();
  return query ? `/shop?${query}` : "/shop";
}

const legend = "mb-3 text-[11px] font-medium tracking-[0.16em] text-brand-ink/50 uppercase";

/**
 * The shop's search, departments, price, stock and sort.
 * A side column on a wide screen; on a phone a "Filters" button that opens the same form in a panel.
 */
export function ShopFilters({ categories, values }: { categories: StoreCategory[]; values: ShopFilterValues }) {
  const router = useRouter();
  const [q, setQ] = useState(values.q);
  const [picked, setPicked] = useState(values.categories);
  const [sort, setSort] = useState(values.sort);
  const [min, setMin] = useState(values.min);
  const [max, setMax] = useState(values.max);
  const [inStock, setInStock] = useState(values.inStock);
  const [open, setOpen] = useState(false);

  const toggle = (name: string, on: boolean) => {
    setPicked((current) => (on ? [...current, name] : current.filter((item) => item !== name)));
  };

  const apply = (event: FormEvent) => {
    event.preventDefault();
    setOpen(false);
    router.push(hrefFor({ q, categories: picked, sort, min, max, inStock }));
  };

  // What is switched on right now, each with the address that switches it off.
  const chips = [
    values.q && { label: `“${values.q}”`, href: hrefFor({ ...values, q: "" }) },
    ...values.categories.map((name) => ({ label: name, href: hrefFor({ ...values, categories: values.categories.filter((item) => item !== name) }) })),
    (values.min || values.max) && { label: values.min && values.max ? `Rs ${values.min} to ${values.max}` : values.min ? `From Rs ${values.min}` : `Up to Rs ${values.max}`, href: hrefFor({ ...values, min: "", max: "" }) },
    values.inStock && { label: "In stock only", href: hrefFor({ ...values, inStock: false }) },
  ].filter((chip): chip is { label: string; href: string } => Boolean(chip));

  const form = (place: "side" | "sheet") => (
    <form onSubmit={apply} className="grid gap-7">
      <div className="grid gap-2">
        <Label htmlFor={`shop-q-${place}`} className="sr-only">Search</Label>
        <div className="relative">
          <Search aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-brand-ink/40" />
          <Input id={`shop-q-${place}`} type="search" value={q} placeholder="Name or code" onValueChange={setQ} className="pl-10" />
        </div>
      </div>

      <fieldset>
        <legend className={legend}>Department</legend>
        <div className="grid gap-0.5">
          {categories.map((category) => {
            const id = `dept-${place}-${category.name.replaceAll(" ", "-")}`;
            return (
              <div key={category.name} className="-mx-2 flex items-center gap-3 rounded-lg px-2 py-2 text-sm transition-colors hover:bg-brand-ink/4">
                <Checkbox id={id} checked={picked.includes(category.name)} onCheckedChange={(on) => toggle(category.name, on)} />
                <Label htmlFor={id} className="flex flex-1 cursor-pointer items-center justify-between font-normal">
                  {category.name}
                  <span className="text-xs text-brand-ink/40 tabular-nums">{category.count}</span>
                </Label>
              </div>
            );
          })}
        </div>
      </fieldset>

      <fieldset>
        <legend className={legend}>Price (Rs)</legend>
        <div className="grid grid-cols-2 gap-2">
          <Input inputMode="numeric" aria-label="Minimum price" placeholder="Min" value={min} onValueChange={setMin} />
          <Input inputMode="numeric" aria-label="Maximum price" placeholder="Max" value={max} onValueChange={setMax} />
        </div>
      </fieldset>

      <div className="flex items-center gap-3">
        <Checkbox id={`shop-stock-${place}`} checked={inStock} onCheckedChange={setInStock} />
        <Label htmlFor={`shop-stock-${place}`} className="cursor-pointer font-normal">In stock only</Label>
      </div>

      <div className="grid gap-2">
        <Label className={legend.replace("mb-3 ", "")}>Sort</Label>
        <Select value={sort} onValueChange={(value) => setSort(value ?? "name")}>
          <SelectTrigger aria-label="Sort">
            <SelectValue>{(value) => SORTS.find((item) => item.id === value)?.label ?? "Name"}</SelectValue>
          </SelectTrigger>
          <SelectContent>
            {SORTS.map((item) => (
              <SelectItem key={item.id} value={item.id}>
                {item.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="flex items-center gap-4">
        <Button type="submit" className="flex-1">Show results</Button>
        <Link href="/shop" className="text-link text-sm" onClick={() => setOpen(false)}>
          Clear
        </Link>
      </div>
    </form>
  );

  return (
    <>
      {/* Phone and tablet: one button, plus what is switched on. */}
      <div className="flex items-center gap-2 lg:hidden">
        <Button type="button" variant="outline" onClick={() => setOpen(true)}>
          <SlidersHorizontal aria-hidden />
          Filters
          {chips.length > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand-ink px-1 text-[11px] leading-none font-semibold text-white tabular-nums">{chips.length}</span>}
        </Button>
      </div>
      {chips.length > 0 && (
        <ul className="mt-3 flex flex-wrap gap-2 lg:hidden">
          {chips.map((chip) => (
            <li key={chip.href + chip.label}>
              <Link href={chip.href} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-brand-ink/6 pr-2 pl-3 text-[13px] transition-colors hover:bg-brand-ink/10">
                {chip.label}
                <X aria-hidden className="size-3.5 text-brand-ink/50" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent side="left" className="gap-0 p-0">
          <SheetHeader className="border-b border-brand-ink/8 px-5 py-4">
            <SheetTitle className="font-serif text-xl tracking-tight">Filters</SheetTitle>
            <SheetDescription className="sr-only">Narrow the range</SheetDescription>
          </SheetHeader>
          <div className="flex-1 overflow-y-auto overscroll-contain px-5 py-5">{form("sheet")}</div>
        </SheetContent>
      </Sheet>

      {/* Wide screens: the form stays beside the products. */}
      <aside className="panel hidden p-5 lg:block">{form("side")}</aside>
    </>
  );
}
