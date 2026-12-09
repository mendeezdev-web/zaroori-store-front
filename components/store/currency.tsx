"use client";

import { createContext, useContext, type ReactNode } from "react";

export type SecondCurrency = { code: string; rate: number };

const CurrencyContext = createContext<SecondCurrency | null>(null);

export function CurrencyProvider({ value, children }: { value: SecondCurrency | null; children: ReactNode }) {
  return <CurrencyContext.Provider value={value}>{children}</CurrencyContext.Provider>;
}

/** "about $3.60" for a rupee amount, or null when the currency is not one the browser knows. */
export function approximate(amount: number, currency: SecondCurrency): string | null {
  try {
    return new Intl.NumberFormat("en", { style: "currency", currency: currency.code, maximumFractionDigits: 2 }).format(amount / currency.rate);
  } catch {
    return null;
  }
}

/** The price in the store's second currency, when the store has set one. Prices are charged in rupees; this is a guide for buyers abroad. */
export function AltPrice({ amount, className }: { amount: number; className?: string }) {
  const currency = useContext(CurrencyContext);
  if (!currency || !Number.isFinite(amount) || amount <= 0) return null;
  const text = approximate(amount, currency);
  if (!text) return null;
  return <span className={className ?? "ml-1.5 text-[0.8em] font-normal opacity-60"}>≈ {text}</span>;
}
