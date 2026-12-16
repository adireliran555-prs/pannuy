"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  MapPin,
  Share2,
  Heart,
  CheckCircle,
  ChevronRight,
  Sparkles,
  Check,
  CalendarX,
} from "lucide-react";
import Button from "@/components/ui/Button";
import PhotoGallery from "@/components/common/PhotoGallery";
import PackageCard from "@/components/common/PackageCard";
import AvailabilityCalendar from "@/components/common/AvailabilityCalendar";
import SimilarSuppliers from "@/components/common/SimilarSuppliers";
import { formatPrice, cn } from "@/lib/utils";
import { cld, CLD_AVATAR, CLD_COVER } from "@/lib/cloudinary-image";
import { CATEGORY_LABELS_SINGULAR } from "@/lib/categories";
import { getEventTypeLabel } from "@/lib/event-types";
import { BRAND_NAME } from "@/lib/branding";
import type { NormalizedSupplier } from "@/lib/supplier";
import type { Category } from "@prisma/client";
import type { PickerPackageDTO } from "@/types/event";
import ProfilePlanPicker from "@/components/plan/PlanSupplierCard";
import { pushRecentlyViewed } from "@/lib/recently-viewed";
import { EVENT_CONTEXT_CHANGED, getEventContext } from "@/lib/event-context";
import { withReturnTo } from "@/lib/return-to";
import { REGIONS, serviceAreaLabel } from "@/lib/regions";

const REGION_LABEL: Record<string, string> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r.label])
);

export default function SupplierProfileClient({
  supplier,
  planMode = false,
  planEventId,
  planPackages = [],
}: {
  supplier: NormalizedSupplier;
  planMode?: boolean;
  planEventId?: string;
  planPackages?: PickerPackageDTO[];
}) {
  const router = useRouter();

  // In plan mode, booking CTAs jump to the in-sidebar package picker instead of
  // the (irrelevant) meeting-booking flow.
  const scrollToPicker = () =>
    document.getElementById("plan-picker")?.scrollIntoView({ behavior: "smooth" });
  const [bioExpanded, setBioExpanded] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [savePending, setSavePending] = useState(false);
  const [shareSuccess, setShareSuccess] = useState(false);
  const [showStickyBar, setShowStickyBar] = useState(false);
  const [dateAvailability, setDateAvailability] = useState<boolean | null>(null);
  const [eventDate, setEventDate] = useState<string | null>(null);

  const refreshEventDate = () => {
    setEventDate(getEventContext()?.date || null);
  };

  useEffect(() => {
    refreshEventDate();
    const onCtx = () => refreshEventDate();
    window.addEventListener(EVENT_CONTEXT_CHANGED, onCtx);
    return () => window.removeEventListener(EVENT_CONTEXT_CHANGED, onCtx);
  }, []);

  useEffect(() => {
    if (!eventDate) {
      setDateAvailability(null);
      return;
    }
    const [y, m] = eventDate.split("-").map(Number);
    fetch(`/api/suppliers/${supplier.slug}/availability?year=${y}&month=${m}`)
      .then((r) => r.json())
      .then((json) => {
        const day = (json.data ?? []).find(
          (d: { date: string }) => d.date === eventDate
        );
        if (!day) {
          setDateAvailability(null);
          return;
        }
        const hasOpen = (day.slots ?? []).some(
          (s: { available: boolean }) => s.available
        );
        setDateAvailability(hasOpen);
      })
      .catch(() => setDateAvailability(null));
  }, [eventDate, supplier.slug]);

  // Track recently viewed + record a profile view (best-effort, deduped per session per supplier)
  useEffect(() => {
    pushRecentlyViewed({ slug: supplier.slug, name: supplier.name });

    const SESSION_KEY = "pannuy_viewed_suppliers_session";
    const viewed: string[] = JSON.parse(sessionStorage.getItem(SESSION_KEY) ?? "[]");
    if (!viewed.includes(supplier.id)) {
      sessionStorage.setItem(SESSION_KEY, JSON.stringify([...viewed, supplier.id]));
      fetch("/api/profile-views", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supplierId: supplier.id, source: "profile" }),
        keepalive: true,
      }).catch(() => {});
    }
  }, [supplier.id, supplier.slug]);

  // Show sticky bar after scrolling past hero
  useEffect(() => {
    const onScroll = () => setShowStickyBar(window.scrollY > 400);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Reflect persisted saved state (best-effort; ignore if unauthenticated)
  useEffect(() => {
    let cancelled = false;
    fetch("/api/saved")
      .then((res) => (res.ok ? res.json() : null))
      .then((json) => {
        if (cancelled || !json?.data) return;
        const found = (json.data as { supplierId: string }[]).some(
          (s) => s.supplierId === supplier.id
        );
        if (found) setIsSaved(true);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [supplier.id]);

  // Persist save toggle; route unauthenticated users to /start
  const handleToggleSave = async () => {
    if (savePending) return;
    setSavePending(true);
    const next = !isSaved;
    setIsSaved(next); // optimistic
    try {
      const res = next
        ? await fetch("/api/saved", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ supplierId: supplier.id }),
          })
        : await fetch(`/api/saved/${supplier.id}`, { method: "DELETE" });

      if (res.status === 401) {
        setIsSaved(!next); // revert
        router.push("/start");
        return;
      }
      if (!res.ok) setIsSaved(!next); // revert on failure
    } catch {
      setIsSaved(!next); // revert
    } finally {
      setSavePending(false);
    }
  };

  const handleShare = async () => {
    const url = window.location.href;
    const text = `בדקו את ${supplier.name} ב־${BRAND_NAME}`;
    if (navigator.share) {
      await navigator.share({ title: supplier.name, text, url }).catch(() => {});
    } else {
      await navigator.clipboard.writeText(url).catch(() => {});
      setShareSuccess(true);
      setTimeout(() => setShareSuccess(false), 2000);
    }
  };

  const bioShort = supplier.bio.length > 200 && !bioExpanded;
  const categoryLabel = CATEGORY_LABELS_SINGULAR[supplier.category] ?? supplier.category;

  const areaLabel = serviceAreaLabel(supplier.areas as string[]);
  const goBook = () =>
    router.push(withReturnTo(`/book/${supplier.id}`, `/suppliers/${supplier.slug}`));
  const eventTypes: string[] = supplier.supportedEventTypes ?? [];
  const roundBtn =
    "flex h-11 w-11 items-center justify-center rounded-full bg-white/95 text-ink shadow-[var(--shadow-card)] hover:bg-white disabled:opacity-60";

  return (
    <div className="min-h-screen bg-surface pb-36 lg:pb-0">
      {/* ── Sticky top bar (shows on scroll) ── */}
      <div
        aria-hidden={!showStickyBar}
        className={cn(
          "fixed inset-x-0 top-0 z-50 border-b border-border bg-surface/90 backdrop-blur-md transition-[translate,opacity] duration-300",
          showStickyBar ? "translate-y-0 opacity-100" : "pointer-events-none -translate-y-full opacity-0"
        )}
      >
        <div className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-4 px-5 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <div className="h-9 w-9 shrink-0 overflow-hidden rounded-full bg-primary-light">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cld(supplier.profilePhoto, CLD_AVATAR)} alt="" loading="lazy" decoding="async" className="h-full w-full object-cover" />
            </div>
            <span className="font-display truncate text-lg font-bold text-text-main">{supplier.name}</span>
          </div>
          <Button size="sm" tabIndex={showStickyBar ? 0 : -1} onClick={planMode ? scrollToPicker : goBook}>
            {planMode ? "בחרו חבילה" : "קבעו פגישה"}
          </Button>
        </div>
      </div>

      {/* ── Cover: the work leads ── */}
      <header className="relative h-[58svh] min-h-[22rem] max-h-[38rem] w-full overflow-hidden bg-primary-light">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cld(supplier.coverPhoto, CLD_COVER)}
          alt={`${supplier.name} - תמונת כיסוי`}
          fetchPriority="high"
          decoding="async"
          className="reveal h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/85 via-ink/20 to-ink/25" />

        {/* Back */}
        <button
          type="button"
          aria-label="חזרה"
          onClick={() => {
            if (window.history.length > 1) router.back();
            else router.push("/search");
          }}
          className={cn(roundBtn, "absolute end-4 top-4")}
        >
          <ChevronRight className="h-5 w-5" />
        </button>

        {/* Share + Save */}
        <div className="absolute start-4 top-4 flex gap-2">
          <button
            type="button"
            aria-label={shareSuccess ? "הקישור הועתק" : "שתפו"}
            onClick={handleShare}
            title={shareSuccess ? "הקישור הועתק!" : "שתפו"}
            className={cn(roundBtn, shareSuccess && "bg-success text-white hover:bg-success")}
          >
            {shareSuccess ? <Check className="h-5 w-5" /> : <Share2 className="h-5 w-5" />}
          </button>
          <button
            type="button"
            aria-label={isSaved ? "הסירו מהשמורים" : "שמרו"}
            aria-pressed={isSaved}
            onClick={handleToggleSave}
            disabled={savePending}
            title={isSaved ? "הסירו מהשמורים" : "שמרו"}
            className={roundBtn}
          >
            <Heart
              className={cn(
                "h-5 w-5 transition-colors duration-200",
                isSaved ? "fill-[#C2413B] stroke-[#C2413B]" : "stroke-ink"
              )}
            />
          </button>
        </div>

        {/* Identity over the photo */}
        <div className="absolute inset-x-0 bottom-0">
          <div className="mx-auto flex max-w-6xl items-end gap-4 px-5 pb-6 sm:gap-5 sm:px-6 sm:pb-10">
            <div
              className="rise h-16 w-16 shrink-0 overflow-hidden rounded-full border-2 border-white/90 bg-primary-light shadow-[var(--shadow-card-hover)] sm:h-24 sm:w-24"
              style={{ "--i": 1 } as React.CSSProperties}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={cld(supplier.profilePhoto, CLD_AVATAR)} alt="" decoding="async" className="h-full w-full object-cover" />
            </div>
            <div className="rise min-w-0 text-white" style={{ "--i": 2 } as React.CSSProperties}>
              <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm font-medium text-white/85">
                <span>{categoryLabel}</span>
                {areaLabel && (
                  <>
                    <span aria-hidden className="text-white/50">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {areaLabel}
                    </span>
                  </>
                )}
              </p>
              <h1 className="mt-1 text-4xl font-bold leading-[1.05] sm:text-5xl lg:text-6xl">
                {supplier.name}
              </h1>
            </div>
          </div>
        </div>
      </header>

      {/* ── Facts strip ── */}
      <div className="border-b border-border bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-5 gap-y-2 px-5 py-4 text-sm sm:px-6">
          {supplier.isVerified && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-success">
              <CheckCircle className="h-4 w-4" />
              ספק מאומת
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 font-semibold text-primary-strong">
            <Sparkles className="h-4 w-4" />
            מהטופ של ישראל
          </span>
          {eventTypes.length > 0 && (
            <span className="text-text-muted">
              {eventTypes.map((id) => getEventTypeLabel(id)).join(" · ")}
            </span>
          )}
        </div>
      </div>

      {/* ── Two-column layout ── */}
      <div className="mx-auto max-w-6xl px-5 py-10 sm:px-6 sm:py-14">
        <div className="flex flex-col gap-12 lg:flex-row lg:gap-14">
          {/* ── Main column ── */}
          <div className="min-w-0 flex-1 space-y-14">
            {/* Portfolio */}
            <section aria-labelledby="portfolio-title">
              <h2 id="portfolio-title" className="mb-5 text-2xl font-bold text-text-main sm:text-3xl">
                תיק עבודות
              </h2>
              <PhotoGallery photos={supplier.portfolio} supplierName={supplier.name} />
            </section>

            {/* About */}
            <section aria-labelledby="about-title">
              <h2 id="about-title" className="mb-4 text-2xl font-bold text-text-main sm:text-3xl">
                אודות
              </h2>
              <p className="max-w-[65ch] whitespace-pre-line text-lg leading-relaxed text-text-main">
                {bioShort ? supplier.bio.slice(0, 200) + "..." : supplier.bio}
              </p>
              {supplier.bio.length > 200 && (
                <button
                  onClick={() => setBioExpanded((v) => !v)}
                  aria-expanded={bioExpanded}
                  className="mt-2 inline-flex min-h-11 items-center text-sm font-bold text-primary-strong hover:text-primary-dark"
                >
                  {bioExpanded ? "הציגו פחות" : "קראו עוד"}
                </button>
              )}
              <div className="mt-6 border-t border-border pt-5">
                <h3 className="mb-3 text-sm font-semibold text-text-muted">אזורי שירות</h3>
                <div className="flex flex-wrap gap-2">
                  {(supplier.areas as string[]).map((area) => (
                    <span
                      key={area}
                      className="rounded-full border border-border bg-white px-3.5 py-1.5 text-sm font-medium text-text-main"
                    >
                      {REGION_LABEL[area] ?? area}
                    </span>
                  ))}
                </div>
              </div>
            </section>

            {/* Packages */}
            <section aria-labelledby="packages-title">
              <h2 id="packages-title" className="mb-6 text-2xl font-bold text-text-main sm:text-3xl">
                חבילות ומחירים
              </h2>
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {supplier.packages.map((pkg: any) => (
                  <PackageCard
                    key={pkg.id}
                    name={pkg.name}
                    price={pkg.price}
                    hours={pkg.hours}
                    includes={pkg.includes}
                    isPopular={pkg.isPopular}
                    onSelect={planMode ? scrollToPicker : goBook}
                  />
                ))}
              </div>
            </section>

            {/* Availability — meeting scheduler; hidden in plan mode where the
                couple is choosing a package, not booking a meeting. */}
            {!planMode && (
              <section aria-labelledby="availability-title">
                <h2 id="availability-title" className="mb-5 text-2xl font-bold text-text-main sm:text-3xl">
                  זמינות
                </h2>
                <div className="rounded-2xl border border-border bg-white p-4 shadow-[var(--shadow-card)] sm:p-6">
                  <div className="mx-auto max-w-md">
                    <AvailabilityCalendar supplierId={supplier.id} />
                  </div>
                  <p className="mt-5 border-t border-border pt-4 text-center text-sm text-text-muted">
                    הפגישה נמשכת כ־60 דקות · שיחת וידאו או טלפון
                  </p>
                </div>
              </section>
            )}
          </div>

          {/* ── Sticky sidebar ── */}
          <aside id="plan-picker" className="w-full shrink-0 scroll-mt-20 lg:w-[22rem]">
            <div className="space-y-5 rounded-2xl border border-border bg-white p-6 shadow-[var(--shadow-card-hover)] lg:sticky lg:top-24">
              {/* Price */}
              {supplier.priceFrom > 0 && (
                <div>
                  <p className="text-sm text-text-muted">מחיר לחבילת בסיס</p>
                  <p className="font-display tnum mt-1 text-4xl font-bold leading-none text-text-main">
                    {formatPrice(supplier.priceFrom)}
                  </p>
                  {supplier.priceTo && (
                    <p className="tnum mt-1.5 text-sm text-text-muted">עד {formatPrice(supplier.priceTo)}</p>
                  )}
                </div>
              )}

              {/* Availability indicator */}
              {eventDate && dateAvailability !== null && (
                <div
                  role="status"
                  className={cn(
                    "flex items-center gap-2 rounded-xl px-4 py-3 text-sm font-semibold",
                    dateAvailability ? "bg-success-light text-success" : "bg-danger-light text-danger"
                  )}
                >
                  {dateAvailability ? <CheckCircle className="h-4 w-4 shrink-0" /> : <CalendarX className="h-4 w-4 shrink-0" />}
                  {dateAvailability ? "פנוי לתאריך שלכם" : "לא פנוי לתאריך שלכם"}
                </div>
              )}
              {!eventDate && (
                <p className="rounded-xl bg-surface px-4 py-3 text-sm text-text-muted">
                  בחרו תאריך אירוע בסרגל למעלה כדי לראות זמינות
                </p>
              )}

              {planMode && planEventId ? (
                /* Plan mode: choose a package for the event, not book a meeting */
                <ProfilePlanPicker
                  variant="sidebar"
                  eventId={planEventId}
                  category={supplier.category as Category}
                  supplierId={supplier.id}
                  supplierName={supplier.name}
                  packages={planPackages}
                />
              ) : (
                <>
                  <div className="space-y-2.5">
                    <Button size="lg" fullWidth onClick={goBook}>
                      קבעו פגישת היכרות
                    </Button>
                    <Button
                      variant="secondary"
                      fullWidth
                      onClick={handleToggleSave}
                      disabled={savePending}
                      aria-pressed={isSaved}
                      leftIcon={
                        <Heart className={cn("h-4 w-4", isSaved && "fill-[#C2413B] stroke-[#C2413B]")} />
                      }
                    >
                      {isSaved ? "נשמר" : "שמרו"}
                    </Button>
                  </div>

                  <div className="space-y-2 border-t border-border pt-4 text-sm leading-relaxed text-text-muted">
                    <p>
                      הקשר הראשון עם הספק נעשה דרך פגישת היכרות. לאחר אישור הפגישה הספק
                      יתקשר אליכם, או שתיפגשו בשיחת וידאו כאן באתר.
                    </p>
                    <p className="font-semibold text-text-main">הפגישה חינמית ואינה מחייבת בחירה</p>
                  </div>
                </>
              )}
            </div>
          </aside>
        </div>
      </div>

      {/* ── Similar Suppliers ── */}
      <SimilarSuppliers currentSupplierId={supplier.id} category={supplier.category} />

      {/* ── Mobile sticky CTA ── */}
      <div className="fixed inset-x-0 bottom-16 z-40 border-t border-border bg-white/95 px-4 py-3 backdrop-blur-md lg:hidden">
        {planMode ? (
          <Button size="lg" fullWidth onClick={scrollToPicker}>
            בחרו חבילה לאירוע
          </Button>
        ) : (
          <Button size="lg" fullWidth onClick={goBook}>
            <span>קבעו פגישה</span>
            {supplier.priceFrom > 0 && (
              <>
                <span aria-hidden className="text-white/60">·</span>
                <span className="tnum font-medium">החל מ־{formatPrice(supplier.priceFrom)}</span>
              </>
            )}
          </Button>
        )}
      </div>
    </div>
  );
}
