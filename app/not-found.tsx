import Link from "next/link";

export default function StoreNotFound() {
  return (
    <div className="store-wrap py-24">
      <h1 className="font-serif text-5xl tracking-tight">That piece is not in the shop.</h1>
      <Link href="/shop" className="mt-8 inline-flex h-12 items-center rounded-full bg-brand-ink px-6 text-sm font-medium text-white">
        Back to the range
      </Link>
    </div>
  );
}
