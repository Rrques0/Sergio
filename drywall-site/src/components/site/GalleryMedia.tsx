import Image from "next/image";
import type { GalleryItem } from "@/config/company";
import { RoomIllustration } from "./RoomIllustration";

/** Real job photo when configured, otherwise an illustrated placeholder. */
export function GalleryMedia({ item, side, priority = false }: { item: GalleryItem; side: "before" | "after"; priority?: boolean }) {
  const photo = side === "before" ? item.beforePhoto : item.afterPhoto;
  if (photo) {
    return <Image src={photo} alt={`${item.title} — ${side}`} fill sizes="(min-width: 1024px) 40vw, 100vw" className="object-cover" priority={priority} />;
  }
  return <RoomIllustration scene={side === "before" ? item.beforeScene : item.afterScene} title={`Illustration placeholder: ${item.title}, ${side}`} />;
}

export function PlaceholderBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-dashed border-safety/60 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-safety uppercase">
      Illustration — replace with real job photo
    </span>
  );
}
