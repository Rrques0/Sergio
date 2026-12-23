import data from "./parts.json";

/** Typed access to the master parts list (parts.json). The 3D model is built and checked from the same file. */
export type PartLayer = "floor" | "framing" | "cavity" | "trim" | "board" | "fastener" | "tape" | "mud" | "finish" | "tool";

export type Part = {
  id: string;
  name: string;
  layer: PartLayer;
  size_in: [number, number, number];
  count: number;
  parent: string | null;
  joint: string;
  material: string;
  specs: [string, string][];
  why: string;
};

export const parts = data.parts as unknown as Part[];
export const partById = new Map(parts.map((p) => [p.id, p]));

export const partCount = parts.reduce((n, p) => n + p.count, 0);
export const screwCount = parts.filter((p) => p.id.includes("screw") && p.layer !== "tool").reduce((n, p) => n + p.count, 0);

/** The order you would meet the parts in if you took the wall apart from the room side. */
export const partGroups: { label: string; ids: string[] }[] = [
  { label: "Finish", ids: ["paint", "primer", "skim"] },
  { label: "Mud", ids: ["coat-3", "coat-2", "coat-1"] },
  { label: "Tape", ids: ["tape", "bead"] },
  { label: "Board", ids: ["board", "return", "screw"] },
  { label: "In the wall", ids: ["insulation", "outlet-box", "cable", "outlet"] },
  { label: "Framing", ids: ["stud", "corner-stud", "plate", "header", "sill", "window"] },
  { label: "Floor", ids: ["subfloor", "floor-screw", "joist"] },
  { label: "Tools", ids: ["work-light", "screw-gun", "knife-6", "knife-12", "mud-pan", "tape-roll", "t-square", "utility-knife", "bucket"] },
];
export const partOrder = partGroups.flatMap((g) => g.ids);

const FRACTIONS: [number, string][] = [
  [0, ""],
  [1 / 16, "1/16"],
  [1 / 8, "1/8"],
  [1 / 4, "1/4"],
  [3 / 8, "3/8"],
  [1 / 2, "1/2"],
  [5 / 8, "5/8"],
  [3 / 4, "3/4"],
  [7 / 8, "7/8"],
  [1, ""],
];

/** 92.625 → "92 5/8" */
export function inches(n: number): string {
  const whole = Math.floor(n);
  const rest = n - whole;
  const [v, label] = FRACTIONS.reduce((a, b) => (Math.abs(b[0] - rest) < Math.abs(a[0] - rest) ? b : a));
  const w = v === 1 ? whole + 1 : whole;
  return [w || !label ? String(w) : "", label].filter(Boolean).join(" ");
}

export const millimetres = (n: number) => Math.round(n * 25.4);
