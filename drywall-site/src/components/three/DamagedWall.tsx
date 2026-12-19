"use client";

import dynamic from "next/dynamic";
import { WallIllustration } from "@/components/site/WallIllustration";
import { LazyScene } from "./LazyScene";

const DamagedWallCanvas = dynamic(() => import("./DamagedWallCanvas"), { ssr: false, loading: () => null });

export function DamagedWall({ className = "" }: { className?: string }) {
  return (
    <LazyScene
      Scene={DamagedWallCanvas}
      fallback={<WallIllustration scene="hole" className="h-full w-full" />}
      className={className}
      label="3D section of drywall with a hole punched through it and cracks spreading from it"
    />
  );
}
