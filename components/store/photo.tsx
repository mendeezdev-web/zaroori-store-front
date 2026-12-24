"use client";

import { useState, type CSSProperties } from "react";
import Image from "next/image";

/**
 * A photo fetched at about the size it is shown, so a small card on a phone does not download the full picture.
 * The parent must be positioned. If the resizing service refuses (its monthly allowance), the original is shown.
 */
export function Photo({ src, alt, sizes, className, style, eager = false }: { src: string; alt: string; sizes: string; className?: string; style?: CSSProperties; eager?: boolean }) {
  const [full, setFull] = useState(false);
  return <Image src={src} alt={alt} fill sizes={sizes} className={className} style={style} loading={eager ? "eager" : "lazy"} unoptimized={full} onError={() => setFull(true)} />;
}
