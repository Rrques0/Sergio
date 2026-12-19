/** Job-site portrait frame with a silhouette, used until real team photos are added in company.ts. */
export function PortraitPlaceholder({ label, className = "" }: { label: string; className?: string }) {
  return (
    <div className={`relative overflow-hidden ${className}`} role="img" aria-label={`Photo placeholder: ${label}`}>
      <svg viewBox="0 0 300 240" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 h-full w-full" aria-hidden="true">
        <defs>
          <linearGradient id="pp-bg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#c9a676" />
            <stop offset="1" stopColor="#7d6448" />
          </linearGradient>
          <linearGradient id="pp-shirt" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#3a3f46" />
            <stop offset="1" stopColor="#24282d" />
          </linearGradient>
        </defs>
        <rect width="300" height="240" fill="url(#pp-bg)" />
        {/* studs + ceiling joists behind */}
        {[20, 70, 120, 230, 280].map((x) => (
          <rect key={x} x={x} y="0" width="14" height="240" fill="#d8b98a" opacity="0.55" />
        ))}
        <rect x="0" y="22" width="300" height="10" fill="#e6cfa8" opacity="0.6" />
        <rect x="0" y="0" width="300" height="240" fill="#1a1d20" opacity="0.18" />
        {/* silhouette, arms crossed */}
        <circle cx="150" cy="92" r="34" fill="#2a2e33" />
        <path d="M70 240 C 72 170, 100 140, 150 136 C 200 140, 228 170, 230 240 Z" fill="url(#pp-shirt)" />
        <path d="M95 196 C 130 182, 170 182, 205 196 L 200 214 C 168 204, 132 204, 100 214 Z" fill="#2f343a" />
      </svg>
      <span className="absolute bottom-2 left-2 rounded-full border border-dashed border-white/40 bg-carbon-900/70 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-plaster uppercase backdrop-blur">
        Photo placeholder
      </span>
    </div>
  );
}
