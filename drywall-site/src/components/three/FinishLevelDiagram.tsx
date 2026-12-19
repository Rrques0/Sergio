/**
 * Cross-section of a taped joint for each GA-214 level — the static fallback for
 * the 3D simulator (reduced motion / no WebGL), and a printable explainer.
 */
const COAT_WIDTH: Record<number, number[]> = {
  0: [],
  1: [],
  2: [90],
  3: [90, 150],
  4: [90, 150, 220],
  5: [90, 150, 220],
};

export function FinishLevelDiagram({ level, className = "" }: { level: number; className?: string }) {
  const cx = 260;
  const boardY = 150;
  return (
    <svg viewBox="0 0 520 260" className={className} role="img" aria-label={`Cross-section of a drywall joint finished to GA-214 Level ${level}`}>
      <rect width="520" height="260" fill="#1a1d20" />
      {/* stud */}
      <rect x={cx - 30} y={boardY + 26} width="60" height="70" fill="#c79a62" />
      <text x={cx} y={boardY + 72} textAnchor="middle" fontSize="12" fill="#3b2a17" fontWeight="700">
        STUD
      </text>
      {/* two sheets with tapered edges */}
      <path d={`M20 ${boardY} L${cx - 70} ${boardY} L${cx - 2} ${boardY + 6} L${cx - 2} ${boardY + 26} L20 ${boardY + 26} Z`} fill="#d9d5cc" />
      <path d={`M500 ${boardY} L${cx + 70} ${boardY} L${cx + 2} ${boardY + 6} L${cx + 2} ${boardY + 26} L500 ${boardY + 26} Z`} fill="#d9d5cc" />
      {/* fasteners */}
      {[cx - 18, cx + 18].map((x) => (
        <rect key={x} x={x - 2} y={boardY + 4} width="4" height="40" fill="#6c7075" />
      ))}
      {level >= 1 && <rect x={cx - 26} y={boardY + 1} width="52" height="4" fill="#e8dcc4" />}
      {level >= 1 && <path d={`M${cx - 70} ${boardY} L${cx - 26} ${boardY + 2} L${cx + 26} ${boardY + 2} L${cx + 70} ${boardY} Z`} fill="#f4f1ea" opacity="0.75" />}
      {(COAT_WIDTH[level] ?? []).map((w, i) => (
        <path
          key={w}
          d={`M${cx - w} ${boardY - i * 3} Q ${cx} ${boardY - 12 - i * 4} ${cx + w} ${boardY - i * 3} Z`}
          fill={["#f4f1ea", "#f7f5f0", "#fbfaf7"][i]}
          stroke="#ff5500"
          strokeOpacity={0.5}
          strokeWidth="1"
        />
      ))}
      {level === 5 && <rect x="20" y={boardY - 19} width="480" height="7" rx="3" fill="#fbf9f6" stroke="#ff5500" strokeWidth="1.5" />}
      <text x="20" y="36" fontSize="20" fill="#fbf9f6" fontWeight="800" fontFamily="var(--font-archivo), sans-serif">
        GA-214 <tspan fill="#ff5500">Level {level}</tspan>
      </text>
      <text x="20" y="60" fontSize="13" fill="#9aa1a8">
        {level === 0 && "Board and fasteners only — no tape, no compound."}
        {level === 1 && "Tape set in compound. Nothing else."}
        {level === 2 && "Tape + one coat over tape and fasteners."}
        {level === 3 && "Two coats over tape and fasteners."}
        {level === 4 && "Three coats over tape and fasteners."}
        {level === 5 && "Three coats + full skim coat over the whole surface."}
      </text>
    </svg>
  );
}
