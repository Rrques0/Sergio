"use client";

import dynamic from "next/dynamic";
import { BlueprintSvg } from "@/components/site/BlueprintSvg";
import { LazyScene } from "./LazyScene";

const BlueprintCanvas = dynamic(() => import("./BlueprintCanvas"), { ssr: false, loading: () => null });

export function BlueprintBuilding({ className = "", scrollTarget }: { className?: string; scrollTarget?: string }) {
  return (
    <LazyScene
      Scene={BlueprintCanvas}
      fallback={<BlueprintSvg className="h-full w-full" />}
      scrollTarget={scrollTarget}
      scrollStart="top top"
      scrollEnd="bottom top"
      className={className}
      label="Blueprint wireframe of a three-storey framed building whose floors separate as you scroll"
    />
  );
}
