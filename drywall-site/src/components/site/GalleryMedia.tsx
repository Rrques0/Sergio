import Image from "next/image";
import type { GalleryItem } from "@/config/company";
import { withBase } from "@/lib/site";

/** Real job photo when configured, otherwise a 3D rendering of the same kind of job (made by pipeline/interior.py). */
export function GalleryMedia({ item, side, priority = false }: { item: GalleryItem; side: "before" | "after"; priority?: boolean }) {
  const photo = side === "before" ? item.beforePhoto : item.afterPhoto;
  const scene = side === "before" ? item.beforeScene : item.afterScene;
  return (
    <Image
      src={photo || withBase(`/img/rooms/${scene}.webp`)}
      alt={photo ? `${item.title}, ${side}` : `3D rendering of ${item.title}, ${side}`}
      fill
      sizes="(min-width: 1024px) 60vw, 100vw"
      className="object-cover"
      priority={priority}
    />
  );
}

export function PlaceholderBadge() {
  return (
    <span className="inline-flex items-center rounded-full border border-dashed border-safety/60 px-2.5 py-0.5 text-[11px] font-semibold tracking-wide text-safety uppercase">
      3D rendering — replace with real job photo
    </span>
  );
}
