import Link from "next/link";

import { ResetPassword } from "@/components/store/account-auth";

export const metadata = { title: "Choose a new password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const params = await searchParams;
  const token = (Array.isArray(params.token) ? params.token[0] : params.token) ?? "";
  return (
    <div className="store-wrap py-12 md:py-20">
      <div className="mx-auto max-w-md">
        <header className="text-center">
          <p className="eyebrow">Account</p>
          <h1 className="mt-3 font-serif text-4xl leading-[1.05] tracking-tight sm:text-5xl">Choose a new password.</h1>
          <p className="mt-4 text-[15px] leading-relaxed text-brand-ink/60">Use 8 characters or more. You will be signed in straight away.</p>
        </header>
        <ResetPassword token={/^[0-9a-f]{64}$/.test(token) ? token : ""} />
        <p className="mt-6 text-center text-sm text-brand-ink/65">
          <Link href="/account" className="text-link text-brand-ink">Back to sign in</Link>
        </p>
      </div>
    </div>
  );
}
