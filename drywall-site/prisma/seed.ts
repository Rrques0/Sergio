/**
 * Seeds the default price sheet. Safe to run any time: existing rows are left
 * exactly as Don edited them; only missing keys are inserted.
 *
 *   npm run prisma:seed
 */
import { PrismaClient } from "@prisma/client";
import { defaultPriceSheet } from "../src/lib/price-sheet-defaults";

const prisma = new PrismaClient();

async function main() {
  let created = 0;
  for (const item of defaultPriceSheet) {
    const existing = await prisma.priceSheetItem.findUnique({ where: { key: item.key } });
    if (existing) continue;
    await prisma.priceSheetItem.create({ data: item });
    created += 1;
  }
  console.log(`Price sheet: ${created} item(s) created, ${defaultPriceSheet.length - created} already present.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
