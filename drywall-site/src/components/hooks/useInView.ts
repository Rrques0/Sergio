"use client";

import { useEffect, useState, type RefObject } from "react";

/** Tracks whether an element is near the viewport. `once` keeps it true after the first hit. */
export function useInView<T extends Element>(ref: RefObject<T | null>, opts: { rootMargin?: string; once?: boolean } = {}): boolean {
  const [inView, setInView] = useState(false);
  const { rootMargin = "200px", once = false } = opts;
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry) return;
        setInView(entry.isIntersecting);
        if (entry.isIntersecting && once) io.disconnect();
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [ref, rootMargin, once]);
  return inView;
}
