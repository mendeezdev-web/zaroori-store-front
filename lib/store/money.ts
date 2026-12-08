export function rupees(amount: number): string {
  return `Rs ${new Intl.NumberFormat("en-PK", { maximumFractionDigits: 0 }).format(amount)}`;
}

/** Seed rows are prefixed so they are obvious in the dashboard. The shop shows the product. */
export function shopName(name: string): string {
  return name.replace(/^Preview\s+/i, "");
}
