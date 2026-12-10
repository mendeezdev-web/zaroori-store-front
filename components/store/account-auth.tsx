"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { fieldClass } from "@/components/ui/input";
import { accountPost } from "@/lib/store/account-client";
import { cn } from "@/lib/utils";

const input = cn(fieldClass, "font-normal");
const label = "grid gap-1.5 text-sm font-medium";
const hint = "font-normal text-muted-foreground";
const submit = cn(buttonVariants({ size: "lg" }), "mt-1 w-full");
const card = "panel mt-8 p-6 sm:p-8";
const errorBox = "rounded-xl bg-destructive/8 px-3.5 py-2.5 text-sm text-destructive";

type Mode = "login" | "register" | "forgot";

export function AccountAuth() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const send = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    setPending(true);
    setError(null);
    setNote(null);
    void accountPost({ action: mode === "forgot" ? "reset-request" : mode, ...data }).then((result) => {
      setPending(false);
      if (!result.ok) return setError(result.error);
      if (mode === "forgot") return setNote(result.message ?? "Check your email.");
      router.refresh();
    });
  };
  const change = (next: Mode) => { setMode(next); setError(null); setNote(null); };

  return (
    <div className={card}>
      <div role="tablist" aria-label="Sign in or make an account" className="grid grid-cols-2 gap-1 rounded-full bg-brand-ink/6 p-1">
        {([["login", "Sign in"], ["register", "New account"]] as const).map(([key, text]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={mode === key}
            onClick={() => change(key)}
            className={cn(
              "h-10 rounded-full px-4 text-sm font-medium transition-colors outline-none focus-visible:ring-3 focus-visible:ring-ring/25",
              mode === key ? "bg-white text-brand-ink shadow-sm ring-1 ring-brand-ink/8" : "text-brand-ink/60 hover:text-brand-ink",
            )}
          >
            {text}
          </button>
        ))}
      </div>

      <form key={mode} className="mt-6 grid gap-4" onSubmit={send}>
        {mode === "register" && <label className={label}>Name<input name="name" required maxLength={120} autoComplete="name" className={input} /></label>}
        <label className={label}>Phone<input name="phone" required inputMode="tel" autoComplete="tel" minLength={6} maxLength={20} className={input} /></label>
        {mode === "register" && (
          <label className={label}>
            <span>Email <span className={hint}>(optional, lets you reset your password)</span></span>
            <input name="email" type="email" maxLength={120} autoComplete="email" className={input} />
          </label>
        )}
        {mode !== "forgot" && (
          <label className={label}>
            Password
            <input name="password" type="password" required minLength={mode === "register" ? 8 : 1} maxLength={200} autoComplete={mode === "register" ? "new-password" : "current-password"} className={input} />
            {mode === "register" && <span className={cn(hint, "text-[13px]")}>8 characters or more.</span>}
          </label>
        )}
        {error && <p role="alert" className={errorBox}>{error}</p>}
        {note && <p role="status" className="rounded-xl bg-brand-ink/5 px-3.5 py-2.5 text-sm text-brand-ink/75">{note}</p>}
        <button type="submit" disabled={pending} className={submit}>
          {pending ? "One moment…" : mode === "login" ? "Sign in" : mode === "register" ? "Make my account" : "Email me a reset link"}
        </button>
        {mode === "login" && <button type="button" className="text-link justify-self-center text-sm text-brand-ink/75" onClick={() => change("forgot")}>Forgot your password?</button>}
        {mode === "forgot" && (
          <button type="button" className="inline-flex items-center gap-1.5 justify-self-center text-sm text-brand-ink/75 hover:text-brand-ink" onClick={() => change("login")}>
            <ArrowLeft aria-hidden className="size-4 rtl:rotate-180" />
            <span className="text-link">Back to sign in</span>
          </button>
        )}
      </form>
    </div>
  );
}

export function ResetPassword({ token }: { token: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(token ? null : "This link is not complete. Open the link in the email again, or ask for a new one.");
  const [pending, setPending] = useState(false);
  return (
    <form
      className={cn(card, "grid gap-4")}
      onSubmit={(e) => {
        e.preventDefault();
        const password = String(new FormData(e.currentTarget).get("password") ?? "");
        setPending(true);
        setError(null);
        void accountPost({ action: "reset", token, password }).then((result) => {
          setPending(false);
          if (!result.ok) return setError(result.error);
          router.push("/account");
          router.refresh();
        });
      }}
    >
      <label className={label}>New password<input name="password" type="password" required minLength={8} maxLength={200} autoComplete="new-password" className={input} /></label>
      {error && <p role="alert" className={errorBox}>{error}</p>}
      <button type="submit" disabled={pending || !token} className={submit}>{pending ? "Saving…" : "Save and sign in"}</button>
    </form>
  );
}
