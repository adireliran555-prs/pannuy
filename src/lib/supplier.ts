// Shared shape + normalizer for the supplier profile.
// Used by both the server page (RSC) and the SWR hook for client routes
// that haven't been converted yet, so the rendered shape stays identical.

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function normalizeSupplier(s: any) {
  const profilePhoto =
    s.photos?.find((p: { type: string }) => p.type === "PROFILE")
      ?.cloudinaryUrl ??
    s.photos?.find((p: { type: string }) => p.type === "PORTFOLIO")
      ?.cloudinaryUrl ??
    "/placeholder-supplier.svg";
  const coverPhoto =
    s.photos?.find((p: { type: string }) => p.type === "COVER")
      ?.cloudinaryUrl ?? profilePhoto;
  const portfolioPhotos =
    s.photos
      ?.filter((p: { type: string }) => p.type === "PORTFOLIO")
      .map((p: { cloudinaryUrl: string }) => p.cloudinaryUrl) ?? [];

  // Packages are stored with `nameHe`; the profile reads `name`.
  const packages = (s.packages ?? []).map(
    (p: { nameHe?: string; name?: string; [key: string]: unknown }) => ({
      ...p,
      name: p.nameHe ?? p.name ?? "",
    })
  );
  // No base price saved → fall back to the cheapest package, never "0 ₪".
  const packagePrices: number[] = packages
    .map((p: { price?: number }) => p.price ?? 0)
    .filter((n: number) => n > 0);
  const cheapest = packagePrices.length > 0 ? Math.min(...packagePrices) : 0;
  const priciest = packagePrices.length > 0 ? Math.max(...packagePrices) : 0;
  const priceFrom = s.basePriceFrom || s.priceFrom || cheapest;
  const priceTo =
    s.basePriceTo ?? s.priceTo ?? (priciest > priceFrom ? priciest : undefined);

  return {
    ...s,
    packages,
    profilePhoto,
    coverPhoto,
    portfolio: portfolioPhotos,
    portfolioPhotos,
    bio: s.bioHe ?? s.bio ?? "",
    areas: s.serviceAreas ?? s.areas ?? [],
    rating: s.ratingAvg ?? s.rating ?? 0,
    priceFrom,
    priceTo,
    responseTime: s.responseTime ?? 2,
    isAvailable: s.isAvailable ?? null,
    reviews: (s.reviews ?? []).map(
      (r: {
        customer?: { name?: string };
        textHe?: string;
        text?: string;
        createdAt?: string | Date;
        date?: string | Date;
        [key: string]: unknown;
      }) => ({
        ...r,
        text: r.textHe ?? r.text ?? "",
        reviewerName: r.customer?.name ?? "אורח",
        date:
          (r.date instanceof Date ? r.date.toISOString() : r.date) ??
          (r.createdAt instanceof Date
            ? r.createdAt.toISOString()
            : r.createdAt) ??
          new Date().toISOString(),
      })
    ),
  };
}

export type NormalizedSupplier = ReturnType<typeof normalizeSupplier>;
