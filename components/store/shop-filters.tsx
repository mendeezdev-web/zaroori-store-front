"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

export function ShopFilters({ categories, values }: { categories: StoreCategory[]; values: ShopFilterValues }) {
  const router = useRouter();
  const [q, setQ] = useState(values.q);
  const [picked, setPicked] = useState(values.categories);
  const [sort, setSort] = useState(values.sort);
  const [min, setMin] = useState(values.min);
  const [max, setMax] = useState(values.max);
  const [inStock, setInStock] = useState(values.inStock);

  const toggle = (name: string, on: boolean) => {
    setPicked((current) => (on ? [...current, name] : current.filter((item) => item !== name)));
  };

  const apply = (event: FormEvent) => {
    event.preventDefault();
    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (picked.length) params.set("category", picked.join(","));
    if (sort !== "name") params.set("sort", sort);
    if (min.trim()) params.set("min", min.trim());
    if (max.trim()) params.set("max", max.trim());
    if (inStock) params.set("stock", "1");
    const query = params.toString();
    router.push(query ? `/shop?${query}` : "/shop");
  };

  return (
    <form onSubmit={apply} className="grid gap-6 rounded-[1.4rem] bg-white p-4 ring-1 ring-brand-ink/10">
      <div className="grid gap-2">
        <Label htmlFor="shop-q">Search</Label>
        <Input id="shop-q" value={q} placeholder="Name or code" onValueChange={setQ} />
      </div>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">Department</legend>
        {categories.map((category) => {
          const id = `dept-${category.name.replaceAll(" ", "-")}`;
          return (
            <div key={category.name} className="flex items-center gap-2 text-sm">
              <Checkbox id={id} checked={picked.includes(category.name)} onCheckedChange={(on) => toggle(category.name, on)} />
              <Label htmlFor={id} className="flex flex-1 items-center justify-between">
                {category.name}
                <span className="text-brand-ink/40 tabular-nums">{category.count}</span>
              </Label>
            </div>
          );
        })}
      </fieldset>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-medium">Price (Rs)</legend>
        <div className="grid grid-cols-2 gap-2">
          <Input inputMode="numeric" aria-label="Minimum price" placeholder="Min" value={min} onValueChange={setMin} />
          <Input inputMode="numeric" aria-label="Maximum price" placeholder="Max" value={max} onValueChange={setMax} />
        </div>
      </fieldset>

      <div className="flex items-center gap-2">
        <Checkbox id="shop-stock" checked={inStock} onCheckedChange={setInStock} />
        <Label htmlFor="shop-stock">In stock only</Label>
      </div>

      <div className="grid gap-2">
        <Label>Sort</Label>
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

      <div className="flex items-center gap-3">
        <Button type="submit">Show results</Button>
        <Link href="/shop" className="text-sm underline decoration-brand-yellow decoration-2 underline-offset-4">
          Clear
        </Link>
      </div>
    </form>
  );
}
