import Link from "next/link";

import { AccountAuth } from "@/components/store/account-auth";
import { AccountHome, type AccountOrder } from "@/components/store/account-home";
import { PageIntro } from "@/components/store/page-intro";
import { currentAccount } from "@/lib/server/account";
import { createAdminClient } from "@/lib/server/admin";
import { listStoreProducts } from "@/lib/server/store-catalog";

export const metadata = { title: "Your account" };

export default async function AccountPage() {
  const account = await currentAccount();
  if (!account) {
    return (
      <div className="store-wrap py-12 md:py-20">
        <div className="mx-auto max-w-md">
          <header className="text-center">
            <p className="eyebrow">Account</p>
            <h1 className="mt-3 font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl">Sign in, or make an account.</h1>
            <p className="mt-4 text-[15px] leading-relaxed text-brand-ink/60">An account keeps your addresses, your wishlist and your orders in one place. You can still order without one.</p>
          </header>
          <AccountAuth />
          <p className="mt-6 text-center text-sm text-brand-ink/65">
            Only want to check one order? <Link href="/order" className="text-link text-brand-ink">Use its number and your phone</Link>.
          </p>
        </div>
      </div>
    );
  }

  const admin = createAdminClient();
  const [orders, addresses, wishlist, products] = await Promise.all([
    admin.from("orders").select("number, status, paid, total, created_at, items:order_items(name, qty)").eq("customer_account_id", account.id).order("created_at", { ascending: false }).limit(50),
    admin.from("customer_addresses").select("id, label, name, phone, address, city").eq("account_id", account.id).order("created_at"),
    admin.from("wishlist_items").select("sku:skus(code)").eq("account_id", account.id).order("created_at", { ascending: false }),
    listStoreProducts().catch(() => []),
  ]);
  const wanted = new Set((wishlist.data ?? []).flatMap((row) => ((Array.isArray(row.sku) ? row.sku[0] : row.sku) as { code?: string } | null)?.code ?? []));
  const orderRows: AccountOrder[] = (orders.data ?? []).map((row) => ({
    number: row.number as string,
    status: row.status as string,
    paid: row.paid === true,
    total: Number(row.total),
    on: new Date(row.created_at as string).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Karachi" }),
    items: ((row.items ?? []) as { name: string; qty: number }[]).map((item) => `${item.name} × ${item.qty}`),
  }));

  return (
    <div className="store-wrap py-12 md:py-16">
      <PageIntro eyebrow="Account" title={`Hello, ${account.name.split(" ")[0]}.`} lede="Your orders, addresses and wishlist." />
      <AccountHome
        account={{ name: account.name, phone: account.phone, email: account.email ?? "" }}
        orders={orderRows}
        addresses={(addresses.data ?? []).map((a) => ({ id: a.id as string, label: a.label as string, name: a.name as string, phone: a.phone as string, address: a.address as string, city: (a.city as string | null) ?? "" }))}
        wishlist={products.filter((product) => wanted.has(product.code)).map((product) => ({ code: product.code, name: product.name, price: product.sell_price, inStock: product.stock_qty > 0 }))}
      />
    </div>
  );
}
