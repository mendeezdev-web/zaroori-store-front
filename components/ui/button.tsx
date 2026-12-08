import { cn } from "@/lib/utils";

const VARIANT = {
  default: "bg-brand-ink text-white hover:bg-brand-ink/90",
  outline: "border border-brand-ink/15 bg-white text-brand-ink hover:bg-brand-yellow",
  ghost: "text-brand-ink hover:bg-brand-ink/5",
} as const;

const SIZE = {
  default: "h-10 px-4",
  lg: "h-12 px-5 text-base",
  icon: "size-10",
} as const;

export function Button({
  variant = "default",
  size = "default",
  className,
  ...props
}: React.ComponentProps<"button"> & { variant?: keyof typeof VARIANT; size?: keyof typeof SIZE }) {
  return (
    <button
      data-slot="button"
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-full text-sm font-medium transition disabled:pointer-events-none disabled:opacity-40",
        VARIANT[variant],
        SIZE[size],
        className,
      )}
      {...props}
    />
  );
}
