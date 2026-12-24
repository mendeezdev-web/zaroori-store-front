/** Shown when the products cannot be read. The reason goes to the server log, not to the shopper. */
export function ShopDown({ reason }: { reason?: unknown }) {
  if (reason) console.error(reason);
  return (
    <div className="mx-auto max-w-xl px-5 py-20 text-center">
      <h1 className="font-serif text-4xl tracking-tight">The shop could not load.</h1>
      <p className="mt-4 text-sm leading-relaxed text-brand-ink/65">Please try again in a minute.</p>
      <a href="" className="text-link mt-6 inline-block text-sm">Try again</a>
    </div>
  );
}
