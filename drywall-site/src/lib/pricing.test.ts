import { test } from "node:test";
import assert from "node:assert/strict";
import { calculateQuote, grossProfitPerLaborHour, type PriceItem } from "./pricing";
import { defaultPriceSheet } from "./price-sheet-defaults";

const items: PriceItem[] = defaultPriceSheet.map(({ key, category, label, unit, amount }) => ({ key, category, label, unit, amount }));
const blank = { repairs: [], sqft: 0, finishLevel: null, textureKey: null, textureSqft: 0, includeTripCharge: false, adjustment: 0 };

test("repair tiers multiply by quantity and apply the minimum charge", () => {
  const r = calculateQuote(items, { ...blank, repairs: [{ key: "repair_small", qty: 1 }] });
  assert.equal(r.subtotal, 175);
  assert.equal(r.minimumApplied, true);
  assert.equal(r.total, 250);
  assert.equal(r.deposit, 75);
});

test("sq ft uses base rate × finish-level multiplier plus texture", () => {
  const r = calculateQuote(items, { ...blank, sqft: 1000, finishLevel: 5, textureKey: "texture_knockdown", textureSqft: 1000 });
  assert.equal(r.lines[0]?.amount, 3037.5);
  assert.equal(r.lines[1]?.amount, 550);
  assert.equal(r.total, 3587.5);
  assert.equal(r.deposit, 1076.25);
});

test("empty quote totals zero without applying the minimum", () => {
  const r = calculateQuote(items, blank);
  assert.equal(r.total, 0);
  assert.equal(r.minimumApplied, false);
});

test("gross profit per labor hour", () => {
  const k = grossProfitPerLaborHour({ quotedPrice: 2000, materialCost: 350, dumpFees: 50, laborHours: 20 });
  assert.equal(k.grossProfit, 1600);
  assert.equal(k.perLaborHour, 80);
  assert.equal(grossProfitPerLaborHour({ quotedPrice: 100, materialCost: 0, dumpFees: 0, laborHours: 0 }).perLaborHour, null);
});
