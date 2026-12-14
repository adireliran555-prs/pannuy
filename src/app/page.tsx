export const revalidate = 60;

import Link from "next/link";
import { ArrowLeft, ChevronLeft, Sparkles } from "lucide-react";
import Navbar from "@/components/common/Navbar";
import HeroSearch from "@/components/common/HeroSearch";
import { serviceAreaLabel } from "@/lib/regions";
import SiteFooter from "@/components/common/SiteFooter";
import SupplierCard from "@/components/common/SupplierCard";
import TopEventsLogo from "@/components/common/TopEventsLogo";
import prisma from "@/lib/prisma";
import { PUBLIC_PHOTO_WHERE } from "@/lib/photo-pii";
import { cld } from "@/lib/cloudinary-image";
import { CATEGORY_LABELS_SINGULAR } from "@/lib/categories";

/** Right-size a photo for its frame (Cloudinary transform, or Unsplash width). */
function sized(url: string, width: number, height: number): string {
  if (url.includes("images.unsplash.com")) {
    return url.replace(/([?&])w=\d+/, `$1w=${width}`);
  }
  return cld(url, `w_${width},h_${height},c_fill,g_auto,f_auto,q_auto`);
}

const STEPS = [
  {
    title: "בחרו תאריך ואזור",
    desc: "ספרו לנו מתי ואיפה האירוע שלכם, ואנחנו נמצא את הספקים שפנויים עבורכם.",
  },
  {
    title: "גלו ספקים פנויים",
    desc: "עיינו בפרופילים, תיקי עבודות, חבילות ומחירים. הכל במקום אחד.",
  },
  {
    title: "קבעו פגישה",
    desc: "בחרו זמן נוח ותאמו פגישת היכרות ישירות. ללא אימיילים, ללא הפתעות.",
  },
];

export default async function HomePage() {
  const [supplierCount, featuredRaw] = await Promise.all([
    prisma.supplier.count({ where: { isActive: true } }),
    prisma.supplier.findMany({
      where: { isActive: true, photos: { some: PUBLIC_PHOTO_WHERE } },
      orderBy: [{ isVerified: "desc" }, { ratingAvg: "desc" }, { ratingCount: "desc" }],
      take: 8,
      select: {
        id: true,
        slug: true,
        name: true,
        serviceAreas: true,
        category: true,
        basePriceFrom: true,
        basePriceTo: true,
        ratingAvg: true,
        ratingCount: true,
        isVerified: true,
        photos: {
          where: PUBLIC_PHOTO_WHERE,
          orderBy: { sortOrder: "asc" },
          select: { cloudinaryUrl: true, type: true },
        },
      },
    }),
  ]);

  const featured = featuredRaw.map((s) => {
    const cover =
      s.photos.find((p) => p.type === "COVER") ??
      s.photos.find((p) => p.type === "PORTFOLIO") ??
      s.photos[0];
    const profile = s.photos.find((p) => p.type === "PROFILE") ?? cover;
    return { ...s, cover: cover.cloudinaryUrl, profile: profile.cloudinaryUrl };
  });

  // Hero collage: three different suppliers, different categories when possible.
  const collage: typeof featured = [];
  for (const s of featured) {
    if (collage.length === 3) break;
    if (!collage.some((c) => c.category === s.category)) collage.push(s);
  }
  for (const s of featured) {
    if (collage.length === 3) break;
    if (!collage.includes(s)) collage.push(s);
  }

  return (
    <div className="flex min-h-screen flex-col pb-16 sm:pb-0">
      <Navbar />

      {/* ── Hero ─────────────────────────────────────────── */}
      <section className="relative">
        <div
          aria-hidden
          className="pointer-events-none absolute inset-0 overflow-hidden bg-[radial-gradient(120%_80%_at_85%_0%,#F3E4D0_0%,transparent_60%)]"
        />
        <div className="relative mx-auto grid max-w-6xl items-start gap-10 px-5 pb-14 pt-8 sm:px-6 sm:pt-14 lg:grid-cols-[minmax(0,33rem)_1fr] lg:gap-14 lg:pb-20 lg:pt-10">
          {/* Words + actions */}
          <div className="mx-auto w-full max-w-md lg:mx-0 lg:max-w-none">
            <div className="rise mb-6 sm:hidden">
              <TopEventsLogo size="md" />
            </div>

            <h1
              className="rise text-[2.5rem] font-bold leading-[1.08] text-text-main sm:text-5xl lg:text-[3.25rem]"
              style={{ "--i": 1 } as React.CSSProperties}
            >
              מצאו את הספקים המושלמים{" "}
              <span className="text-primary-strong">לאירוע שלכם</span>
            </h1>

            <p
              className="rise mt-4 text-base leading-relaxed text-text-muted sm:text-lg"
              style={{ "--i": 2 } as React.CSSProperties}
            >
              ספקים מאומתים, זמינות בזמן אמת וקביעת פגישה ישירות.
            </p>

            {/* Mobile photo strip */}
            {collage.length === 3 && (
              <div
                className="rise mt-6 grid grid-cols-3 gap-2 lg:hidden"
                style={{ "--i": 3 } as React.CSSProperties}
              >
                {collage.map((s) => (
                  <Link
                    key={s.id}
                    href={`/suppliers/${s.slug}`}
                    aria-label={s.name}
                    className="pressable block aspect-[3/4] overflow-hidden rounded-2xl bg-primary-light"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={sized(s.cover, 400, 533)}
                      alt=""
                      className="h-full w-full object-cover"
                      decoding="async"
                    />
                  </Link>
                ))}
              </div>
            )}

            <div className="rise mt-7 lg:mt-6" style={{ "--i": 4 } as React.CSSProperties}>
              {/* Primary path: plan with us */}
              <Link
                href="/plan"
                className="pressable group flex items-center gap-4 rounded-2xl bg-ink p-4 text-start text-white shadow-[var(--shadow-card-hover)] hover:bg-ink-soft sm:p-5"
              >
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-primary/20 text-primary">
                  <Sparkles className="h-6 w-6" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-lg font-bold leading-tight">בואו נתכנן אירוע יחד</span>
                  <span className="mt-1 block text-sm leading-snug text-white/75">
                    נלווה אתכם צעד־צעד: אולם, קייטרינג, צלם והכל בתקציב שלכם
                  </span>
                </span>
                <ChevronLeft className="h-5 w-5 shrink-0 text-white/70 transition-[translate] duration-200 group-hover:-translate-x-1" />
              </Link>

              <div className="my-5 flex items-center gap-3 lg:my-4">
                <div className="h-px flex-1 bg-border-strong/70" />
                <span className="text-sm text-text-muted">או יודעים מה אתם מחפשים?</span>
                <div className="h-px flex-1 bg-border-strong/70" />
              </div>

              {/* Secondary path: quick search */}
              <HeroSearch />

              <p className="mt-4 text-center text-sm text-text-muted">
                נרשמים בקוד אימות תוך דקה ורואים מי פנוי.{" "}
                <Link href="/start" className="font-semibold text-primary-strong underline">
                  כבר רשומים? התחברו
                </Link>
              </p>
            </div>
          </div>

          {/* Desktop collage: the suppliers themselves */}
          {collage.length === 3 && (
            <div className="hidden lg:sticky lg:top-24 lg:grid lg:grid-cols-5 lg:grid-rows-2 lg:gap-4" aria-label="ספקים נבחרים">
              {collage.map((s, i) => (
                <Link
                  key={s.id}
                  href={`/suppliers/${s.slug}`}
                  className={
                    "group relative block overflow-hidden rounded-3xl bg-primary-light shadow-[var(--shadow-card-hover)] " +
                    (i === 0 ? "col-span-3 row-span-2 aspect-[4/5]" : "col-span-2")
                  }
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={i === 0 ? sized(s.cover, 1000, 1250) : sized(s.cover, 700, 600)}
                    alt={`${s.name}, ${CATEGORY_LABELS_SINGULAR[s.category] ?? s.category}`}
                    className="reveal photo-zoom-target h-full w-full object-cover"
                    style={{ "--i": i + 1 } as React.CSSProperties}
                    decoding="async"
                    fetchPriority={i === 0 ? "high" : undefined}
                  />
                  <span className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/70 via-transparent to-transparent" />
                  <span className="absolute inset-x-0 bottom-0 p-5 text-white">
                    <span className="block text-xs font-medium text-white/80">
                      {CATEGORY_LABELS_SINGULAR[s.category] ?? s.category}
                    </span>
                    <span className={"font-display block font-bold leading-tight " + (i === 0 ? "text-2xl" : "text-lg")}>
                      {s.name}
                    </span>
                  </span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ── Featured suppliers ───────────────────────────── */}
      {featured.length > 0 && (
        <section className="border-t border-border bg-white px-5 py-16 sm:px-6 sm:py-24">
          <div className="mx-auto max-w-6xl">
            <div className="mb-8 flex items-end justify-between gap-6 sm:mb-12">
              <div>
                <h2 className="text-3xl font-bold text-text-main sm:text-4xl">ספקים מהטופ של ישראל</h2>
                <p className="mt-2 max-w-md text-text-muted">
                  קהילה סגורה של ספקים מאומתים. כל פרופיל נבדק לפני שהוא עולה.
                </p>
              </div>
              <Link
                href="/search"
                className="group hidden shrink-0 items-center gap-1.5 text-sm font-bold text-primary-strong hover:text-primary-dark sm:inline-flex"
              >
                לכל הספקים
                <ArrowLeft className="h-4 w-4 transition-[translate] duration-200 group-hover:-translate-x-1" />
              </Link>
            </div>

            <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-x-6 sm:gap-y-10 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {featured.map((s) => (
                <SupplierCard
                  key={s.id}
                  id={s.id}
                  slug={s.slug}
                  name={s.name}
                  city={serviceAreaLabel(s.serviceAreas)}
                  profilePhoto={s.profile}
                  coverPhoto={s.cover}
                  rating={s.ratingAvg}
                  ratingCount={s.ratingCount}
                  priceFrom={s.basePriceFrom ?? 0}
                  priceTo={s.basePriceTo ?? undefined}
                  category={s.category}
                  isVerified={s.isVerified}
                  className="w-[72vw] max-w-[18rem] shrink-0 snap-start sm:w-auto sm:max-w-none"
                />
              ))}
            </div>

            <Link
              href="/search"
              className="pressable mt-8 flex h-12 items-center justify-center gap-1.5 rounded-full border border-border-strong text-sm font-bold text-primary-strong sm:hidden"
            >
              לכל הספקים
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </div>
        </section>
      )}

      {/* ── How it works ─────────────────────────────────── */}
      <section className="px-5 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <h2 className="max-w-lg text-3xl font-bold text-text-main sm:text-4xl">
            שלושה צעדים, מהתאריך ועד הפגישה
          </h2>

          <ol className="mt-10 grid gap-0 sm:mt-14 sm:grid-cols-3 sm:gap-10">
            {STEPS.map(({ title, desc }, i) => (
              <li
                key={title}
                className="flex gap-5 border-t border-border-strong py-6 sm:block sm:py-0 sm:pt-6"
              >
                <span className="font-display tnum block text-5xl font-medium leading-none text-primary-strong sm:text-6xl">
                  {i + 1}
                </span>
                <div className="sm:mt-6">
                  <h3 className="text-lg font-bold text-text-main">{title}</h3>
                  <p className="mt-1.5 leading-relaxed text-text-muted">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── Statement ────────────────────────────────────── */}
      <section className="bg-ink px-5 py-20 text-white sm:px-6 sm:py-28">
        <div className="mx-auto max-w-4xl">
          <p className="font-display text-3xl font-medium leading-[1.25] sm:text-5xl sm:leading-[1.2]">
            <span className="tnum text-primary">{supplierCount}</span> ספקים מהטופ של ישראל.
            כולם מאומתים, והיומן של כל אחד מהם מעודכן{" "}
            <span className="text-primary">בזמן אמת</span>.
          </p>
          <div className="mt-10 flex flex-col gap-3 sm:flex-row">
            <Link
              href="/plan"
              className="pressable inline-flex h-12 items-center justify-center rounded-full bg-primary px-8 font-bold text-ink hover:bg-primary-light"
            >
              בואו נתכנן אירוע יחד
            </Link>
            <Link
              href="/search"
              className="pressable inline-flex h-12 items-center justify-center rounded-full border border-white/25 px-8 font-bold text-white hover:border-white/60"
            >
              חפשו ספקים פנויים
            </Link>
          </div>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
