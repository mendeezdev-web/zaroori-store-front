import Link from "next/link";

import { buttonVariants } from "@/components/ui/button";

export default function StoreNotFound() {
  return (
    <div className="store-wrap flex min-h-[60vh] flex-col items-center justify-center py-20 text-center md:py-28">
      <p aria-hidden className="font-serif text-8xl leading-none tracking-tight text-brand-ink/10 md:text-9xl">404</p>
      <h1 className="mt-6 max-w-2xl font-serif text-4xl leading-[1.05] tracking-tight text-balance sm:text-5xl md:text-6xl">That piece is not in the shop.</h1>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
        <Link href="/shop" className={buttonVariants({ variant: "default", size: "lg" })}>
          Back to the range
        </Link>
        <Link href="/" className={buttonVariants({ variant: "outline", size: "lg" })}>
          Home
        </Link>
      </div>
    </div>
  );
}
