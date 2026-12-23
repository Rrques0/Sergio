import { withBase } from "@/lib/site";

/** Quote page: a broken wall section with a sheet of orange light sweeping over it. Rendered by pipeline/props.py. */
export function DamagedWall({ className = "" }: { className?: string }) {
  return (
    <div className={`relative ${className}`} role="img" aria-label="3D rendering of a cut-out wall section with a hole and cracks">
      <div aria-hidden="true" className="absolute inset-x-[16%] inset-y-[5%] flex items-center justify-center">
        <div className="relative h-full">
          {/* eslint-disable-next-line @next/next/no-img-element -- already a small WebP cut-out */}
          <img src={withBase("/img/props/chunk.webp")} alt="" width={624} height={743} className="h-full w-auto object-contain" />
          <div className="absolute inset-x-[-22%] inset-y-[8%] overflow-hidden mix-blend-screen">
            <div className="scan-beam absolute inset-x-0 top-[-14%] h-full">
              <div className="h-[14%] bg-gradient-to-b from-transparent to-safety/45 [clip-path:polygon(8%_0,92%_0,100%_100%,0_100%)]" />
              <div className="h-[2px] bg-gradient-to-r from-transparent via-[#ffb27a] to-transparent shadow-[0_0_16px_3px_rgba(255,96,16,0.75)]" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
