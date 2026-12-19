/**
 * Static architectural diagram of the wall assembly — the reduced-motion / no-WebGL
 * fallback for the 3D hero, and the placeholder shown while the canvas loads.
 */
const LAYERS = [
  { label: "Framing studs", fill: "#c79a62", stroke: "#8f6a3d" },
  { label: "Gypsum board", fill: "#d9d5cc", stroke: "#a9a397" },
  { label: "Paper tape", fill: "#efe4cf", stroke: "#c8b996" },
  { label: "Joint compound", fill: "#f4f1ea", stroke: "#cfc8ba" },
  { label: "Finished surface", fill: "#fbf9f6", stroke: "#ff5500" },
];

export function WallLayersDiagram({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 520 420" className={className} role="img" aria-label="Exploded wall assembly: framing studs, gypsum board, paper tape, joint compound, and finished surface">
      <defs>
        <pattern id="wl-grid" width="20" height="20" patternUnits="userSpaceOnUse">
          <path d="M20 0H0V20" fill="none" stroke="rgba(255,255,255,0.05)" />
        </pattern>
      </defs>
      <rect width="520" height="420" fill="url(#wl-grid)" />
      {LAYERS.map((layer, i) => {
        const dx = i * 52;
        const dy = i * -30;
        const x = 40 + dx;
        const y = 150 + dy;
        return (
          <g key={layer.label}>
            {/* isometric panel */}
            <path
              d={`M${x} ${y + 60} L${x + 160} ${y} L${x + 160} ${y + 170} L${x} ${y + 230} Z`}
              fill={layer.fill}
              stroke={layer.stroke}
              strokeWidth={i === 4 ? 2.5 : 1.5}
              opacity={i === 0 ? 1 : 0.94}
            />
            {i === 0 &&
              [0.12, 0.37, 0.62, 0.87].map((t) => (
                <path
                  key={t}
                  d={`M${x + 160 * t} ${y + 60 - 60 * t} L${x + 160 * t} ${y + 230 - 60 * t}`}
                  stroke="#8f6a3d"
                  strokeWidth="9"
                  opacity="0.55"
                />
              ))}
            {i === 2 && <path d={`M${x + 80} ${y + 30} L${x + 80} ${y + 200}`} stroke="#c8b996" strokeWidth="10" />}
            {i === 3 && <path d={`M${x + 80} ${y + 30} L${x + 80} ${y + 200}`} stroke="#ebe5d8" strokeWidth="26" opacity="0.9" />}
            <line x1={x + 160} y1={y + 6} x2={x + 196} y2={y - 6} stroke="rgba(255,255,255,0.35)" strokeDasharray="3 3" />
            <text x={x + 200} y={y - 4} fill="#fbf9f6" fontSize="14" fontFamily="var(--font-archivo), sans-serif" fontWeight="700">
              <tspan fill="#ff5500">0{i + 1}</tspan> {layer.label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
