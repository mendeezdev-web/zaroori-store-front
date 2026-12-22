import { Bath, Brush, Crown, Gamepad2, Gem, Gift, Luggage, NotebookPen, Pencil, ShoppingBag, Smartphone, Sparkles, WandSparkles, Droplets, Flower2, HandHeart, type LucideIcon, type LucideProps } from "lucide-react";

import { artTone, codeHash, deptOf, type DeptIcon } from "@/lib/store/blush";
import { cn } from "@/lib/utils";

const ICONS: Record<DeptIcon, LucideIcon> = {
  droplets: Droplets, brush: Brush, wand: WandSparkles, flower: Flower2, "hand-heart": HandHeart, bath: Bath, crown: Crown,
  gem: Gem, bag: ShoppingBag, pencil: Pencil, notebook: NotebookPen, phone: Smartphone, luggage: Luggage, gift: Gift,
  gamepad: Gamepad2, sparkles: Sparkles,
};

/** A department's icon. */
export function DeptGlyph({ category, className, ...props }: { category: string } & LucideProps) {
  const Icon = ICONS[deptOf(category).icon];
  return <Icon aria-hidden className={className} {...props} />;
}

/**
 * Stands in for a product photo until the shop has one: the department's pastel, a glossy bubble with its icon
 * and a few twinkles. Each product gets its own arrangement, so a grid of them still looks alive.
 */
export function ProductArt({ code, category, className }: { code: string; category: string; className?: string }) {
  const dept = deptOf(category);
  const hash = codeHash(code);
  const tone = artTone(category, code);
  const tilt = (hash % 5) * 6 - 12;
  const spots = [
    { top: `${12 + (hash % 18)}%`, left: `${10 + ((hash >> 3) % 20)}%`, size: "1.1rem", delay: "0s" },
    { top: `${62 + ((hash >> 5) % 22)}%`, left: `${68 + ((hash >> 2) % 18)}%`, size: "0.8rem", delay: "0.9s" },
    { top: `${18 + ((hash >> 4) % 20)}%`, left: `${72 + ((hash >> 6) % 14)}%`, size: "0.65rem", delay: "1.6s" },
  ];
  return (
    <div
      aria-hidden
      className={cn("bl-art absolute inset-0 overflow-hidden", className)}
      style={{ background: `radial-gradient(120% 90% at 20% 10%, #fff 0%, ${tone} 55%, color-mix(in oklab, ${tone} 82%, ${dept.deep}) 140%)` }}
    >
      <span className="bl-dots absolute inset-0 opacity-40" />
      <span
        className="bl-blob absolute top-1/2 left-1/2 size-[58%] -translate-x-1/2 -translate-y-1/2 shadow-[inset_0_-10px_24px_rgb(255_255_255/0.55),0_18px_32px_-14px_rgb(0_0_0/0.18)]"
        style={{ background: `linear-gradient(145deg, rgb(255 255 255 / 0.95), color-mix(in oklab, ${tone} 60%, #fff))` }}
      />
      <span className="absolute top-1/2 left-1/2 grid -translate-x-1/2 -translate-y-1/2 place-items-center" style={{ transform: `translate(-50%, -50%) rotate(${tilt}deg)` }}>
        <DeptGlyph category={category} className="size-[3.1rem] drop-shadow-sm sm:size-14" strokeWidth={1.6} style={{ color: dept.deep }} />
      </span>
      {spots.map((spot, index) => (
        <span key={index} className="bl-sparkle bl-twinkle absolute" style={{ top: spot.top, left: spot.left, width: spot.size, height: spot.size, color: dept.deep, animationDelay: spot.delay, opacity: 0.7 }} />
      ))}
    </div>
  );
}
