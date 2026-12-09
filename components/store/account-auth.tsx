"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";

import { accountPost } from "@/lib/store/account-client";

const input = "h-12 rounded-full border border-brand-ink/10 bg-white px-4 font-normal outline-none focus:border-brand-ink";
const label = "grid gap-2 text-sm font-medium";
const submit = "h-12 rounded-full bg-brand-ink text-sm font-medium text-white disabled:opacity-60";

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
    <div className="mt-10 max-w-lg">
      <div role="tablist" aria-label="Sign in or make an account" className="inline-flex rounded-full bg-white p-1 ring-1 ring-brand-ink/10">
        {([["login", "Sign in"], ["register", "New account"]] as const).map(([key, text]) => (
          <button key={key} type="button" role="tab" aria-selected={mode === key} onClick={() => change(key)} className={`h-10 rounded-full px-5 text-sm font-medium ${mode === key ? "bg-brand-ink text-white" : ""}`}>
            {text}
          </button>
        ))}
      </div>

      <form key={mode} className="mt-6 grid gap-4" onSubmit={send}>
        {mode === "register" && <label className={label}>Name<input name="name" required maxLength={120} autoComplete="name" className={input} /></label>}
        <label className={label}>Phone<input name="phone" required inputMode="tel" autoComplete="tel" minLength={6} maxLength={20} className={input} /></label>
        {mode === "register" && (
          <label className={label}>
            <span>Email <span className="font-normal text-brand-ink/50">(optional, lets you reset your password)</span></span>
            <input name="email" type="email" maxLength={120} autoComplete="email" className={input} />
          </label>
        )}
        {mode !== "forgot" && (
          <label className={label}>
            Password
            <input name="password" type="password" required minLength={mode === "register" ? 8 : 1} maxLength={200} autoComplete={mode === "register" ? "new-password" : "current-password"} className={input} />
            {mode === "register" && <span className="font-normal text-brand-ink/55">8 characters or more.</span>}
          </label>
        )}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {note && <p role="status" className="text-sm text-brand-ink/70">{note}</p>}
        <button type="submit" disabled={pending} className={submit}>
          {pending ? "One moment…" : mode === "login" ? "Sign in" : mode === "register" ? "Make my account" : "Email me a reset link"}
        </button>
        {mode === "login" && <button type="button" className="justify-self-start text-sm underline underline-offset-4" onClick={() => change("forgot")}>Forgot your password?</button>}
        {mode === "forgot" && <button type="button" className="justify-self-start text-sm underline underline-offset-4" onClick={() => change("login")}>Back to sign in</button>}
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
      className="mt-10 grid max-w-lg gap-4"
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
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      <button type="submit" disabled={pending || !token} className={submit}>{pending ? "Saving…" : "Save and sign in"}</button>
    </form>
  );
}
