import prisma from "@/lib/prisma";

/**
 * The "starting from" price shown on cards, search filters and the profile
 * comes from supplier.basePriceFrom. Suppliers who only defined packages
 * (signup, landing-page scan) never set it, which surfaced as "0 ₪".
 * When it is missing, derive it from the cheapest package. A range the
 * supplier typed themselves is never overwritten.
 */
export async function fillBasePriceFromPackages(supplierId: string) {
  const supplier = await prisma.supplier.findUnique({
    where: { id: supplierId },
    select: { basePriceFrom: true, packages: { select: { price: true } } },
  });
  if (!supplier || supplier.basePriceFrom) return;

  const prices = supplier.packages.map((p) => p.price).filter((p) => p > 0);
  if (prices.length === 0) return;

  const from = Math.min(...prices);
  const to = Math.max(...prices);
  await prisma.supplier.update({
    where: { id: supplierId },
    data: { basePriceFrom: from, basePriceTo: to > from ? to : null },
  });
}
