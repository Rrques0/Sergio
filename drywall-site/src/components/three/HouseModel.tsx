"use client";

import dynamic from "next/dynamic";
import { LazyScene } from "./LazyScene";

const HouseCanvas = dynamic(() => import("./HouseCanvas"), { ssr: false, loading: () => null });

function HouseFallback() {
  return (
    <svg viewBox="0 0 400 260" className="h-full w-full" aria-hidden="true">
      <polygon points="40,190 200,250 360,190 200,130" fill="#5d8a3e" />
      <polygon points="40,190 200,250 200,262 40,202" fill="#4a3626" />
      <polygon points="360,190 200,250 200,262 360,202" fill="#3a2a1d" />
      <polygon points="110,170 200,205 200,110 110,75" fill="#d9cbb2" />
      <polygon points="200,205 290,170 290,75 200,110" fill="#c7b89e" />
      <polygon points="100,78 200,118 200,60 155,30" fill="#4a4e54" />
      <polygon points="200,118 300,78 245,40 200,60" fill="#3c4045" />
      <rect x="225" y="140" width="40" height="40" fill="#f5f2ec" transform="skewY(-21) translate(0 88)" />
      <rect x="130" y="110" width="24" height="26" fill="#2b3f55" transform="skewY(21) translate(0 -52)" />
    </svg>
  );
}

export function HouseModel({ className = "" }: { className?: string }) {
  return <LazyScene Scene={HouseCanvas} fallback={<HouseFallback />} className={className} label="3D model of a two-storey suburban home with an attached garage" />;
}
