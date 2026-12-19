"use client";

import dynamic from "next/dynamic";
import { WallIllustration } from "@/components/site/WallIllustration";
import { LazyScene } from "./LazyScene";

const MuddingCanvas = dynamic(() => import("./MuddingCanvas"), { ssr: false, loading: () => null });

export function MuddingHero({ className = "" }: { className?: string }) {
  return (
    <LazyScene
      Scene={MuddingCanvas}
      fallback={<WallIllustration scene="taped" className="h-full w-full object-cover" />}
      className={className}
      label="A taping knife spreading a band of joint compound across a taped drywall seam"
    />
  );
}
