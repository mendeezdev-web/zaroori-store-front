import { ResetPassword } from "@/components/store/account-auth";
import { PageIntro } from "@/components/store/page-intro";

export const metadata = { title: "Choose a new password" };

export default async function ResetPage({ searchParams }: { searchParams: Promise<{ token?: string | string[] }> }) {
  const params = await searchParams;
  const token = (Array.isArray(params.token) ? params.token[0] : params.token) ?? "";
  return (
    <div className="store-wrap py-12 md:py-16">
      <PageIntro eyebrow="Account" title="Choose a new password." lede="Use 8 characters or more. You will be signed in straight away." />
      <ResetPassword token={/^[0-9a-f]{64}$/.test(token) ? token : ""} />
    </div>
  );
}
