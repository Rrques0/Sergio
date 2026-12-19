/**
 * Default price-sheet rows. Seeded by `prisma/seed.ts` and inserted automatically
 * the first time the quote builder runs on an empty database.
 *
 * These are STARTER numbers so the quote builder works on day one.
 * Don sets the real rates in /admin/price-sheet — the seed never overwrites edited rows.
 */
export type PriceCategoryName = "REPAIR_TIER" | "SQFT_RATE" | "FINISH_LEVEL" | "TEXTURE_ADDON" | "SETTING";

export type DefaultPriceItem = {
  key: string;
  category: PriceCategoryName;
  label: string;
  unit: string;
  amount: number;
  description: string;
  sortOrder: number;
};

const STARTER = "Starter rate — set your real price in the price sheet.";

export const defaultPriceSheet: DefaultPriceItem[] = [
  { key: "repair_small", category: "REPAIR_TIER", label: "Small repair (nail pops, holes up to 4 in.)", unit: "each", amount: 175, description: STARTER, sortOrder: 10 },
  { key: "repair_medium", category: "REPAIR_TIER", label: "Medium patch (4 in. – 12 in.)", unit: "each", amount: 275, description: STARTER, sortOrder: 20 },
  { key: "repair_large", category: "REPAIR_TIER", label: "Large patch (12 in. – 4 ft, new board)", unit: "each", amount: 425, description: STARTER, sortOrder: 30 },
  { key: "repair_crack", category: "REPAIR_TIER", label: "Crack or corner-bead re-tape (up to 8 ft run)", unit: "each", amount: 225, description: STARTER, sortOrder: 40 },
  { key: "repair_ceiling_water", category: "REPAIR_TIER", label: "Ceiling water-damage section (up to one 4×8 sheet)", unit: "each", amount: 650, description: STARTER, sortOrder: 50 },

  { key: "sqft_hang_finish", category: "SQFT_RATE", label: "Hang + finish, Level 4 base", unit: "per sq ft of board", amount: 2.25, description: STARTER, sortOrder: 10 },

  { key: "finish_level_0", category: "FINISH_LEVEL", label: "Level 0 — no taping or finishing", unit: "× base rate", amount: 0.45, description: "Multiplier on the sq ft base rate.", sortOrder: 0 },
  { key: "finish_level_1", category: "FINISH_LEVEL", label: "Level 1 — tape set in compound", unit: "× base rate", amount: 0.6, description: "Multiplier on the sq ft base rate.", sortOrder: 1 },
  { key: "finish_level_2", category: "FINISH_LEVEL", label: "Level 2 — tape + one coat", unit: "× base rate", amount: 0.75, description: "Multiplier on the sq ft base rate.", sortOrder: 2 },
  { key: "finish_level_3", category: "FINISH_LEVEL", label: "Level 3 — two coats", unit: "× base rate", amount: 0.88, description: "Multiplier on the sq ft base rate.", sortOrder: 3 },
  { key: "finish_level_4", category: "FINISH_LEVEL", label: "Level 4 — three coats (standard)", unit: "× base rate", amount: 1, description: "Multiplier on the sq ft base rate.", sortOrder: 4 },
  { key: "finish_level_5", category: "FINISH_LEVEL", label: "Level 5 — full skim coat", unit: "× base rate", amount: 1.35, description: "Multiplier on the sq ft base rate.", sortOrder: 5 },

  { key: "texture_knockdown", category: "TEXTURE_ADDON", label: "Knockdown", unit: "per sq ft", amount: 0.55, description: STARTER, sortOrder: 10 },
  { key: "texture_orange_peel", category: "TEXTURE_ADDON", label: "Orange peel", unit: "per sq ft", amount: 0.45, description: STARTER, sortOrder: 20 },
  { key: "texture_skip_trowel", category: "TEXTURE_ADDON", label: "Skip trowel", unit: "per sq ft", amount: 0.75, description: STARTER, sortOrder: 30 },
  { key: "texture_smooth", category: "TEXTURE_ADDON", label: "Smooth (no texture)", unit: "per sq ft", amount: 0, description: "Smooth walls — pair with Level 5 for glossy paint or raking light.", sortOrder: 40 },

  { key: "deposit_percent", category: "SETTING", label: "Deposit", unit: "% of total", amount: 30, description: "Deposit requested when a quote is accepted.", sortOrder: 10 },
  { key: "minimum_charge", category: "SETTING", label: "Minimum job charge", unit: "$", amount: 250, description: STARTER, sortOrder: 20 },
  { key: "trip_charge", category: "SETTING", label: "Trip charge (optional line)", unit: "$", amount: 0, description: "Added only when the trip-charge box is checked.", sortOrder: 30 },
];
