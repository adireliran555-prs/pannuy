"use client";

import { useState, useEffect, useRef, Suspense } from "react";
import Link from "next/link";
import { useSearchParams, useRouter } from "next/navigation";
import { SlidersHorizontal, X, ChevronDown, Check, Info, Loader2 } from "lucide-react";
import { useSuppliers, NormalizedSupplier } from "@/hooks/useSuppliers";
import { useSaved } from "@/hooks/useSaved";
import { CATEGORY_LABELS } from "@/lib/categories";
import SupplierCard from "@/components/common/SupplierCard";
import { SupplierCardSkeleton } from "@/components/ui/Skeleton";
import EmptyState from "@/components/ui/EmptyState";
import Button from "@/components/ui/Button";
import DatePickerField from "@/components/ui/DatePickerField";
import Modal from "@/components/ui/Modal";
import { cn } from "@/lib/utils";
import { setEventContext, getEventContext } from "@/lib/event-context";
import { REGIONS } from "@/lib/regions";
import {
  readRecentlyViewed,
  RECENTLY_VIEWED_KEY,
  type RecentView,
} from "@/lib/recently-viewed";

interface InitialData {
  suppliers: NormalizedSupplier[];
  total: number;
  page: number;
  totalPages: number;
  areaFallback: boolean;
}

interface Filters {
  date: string;
  priceMax: number;
  sortBy: "relevance" | "priceAsc" | "priceDesc";
}

const ALL_CATEGORIES = "ALL";

const REGION_LABEL: Record<string, string> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r.label])
);
const regionLabel = (id: string) => REGION_LABEL[id] ?? id;

function SearchContent({ initialData }: { initialData?: InitialData }) {
  const searchParams = useSearchParams();
  const router = useRouter();

  const areasParam = searchParams.get("areas") || "";
  const initialAreas = areasParam ? areasParam.split(",").filter(Boolean) : [];
  const initialCategory = searchParams.get("category") || ALL_CATEGORIES;
  const initialEventType =
    searchParams.get("eventType") || getEventContext()?.eventType || undefined;

  const [filters, setFilters] = useState<Filters>({
    date: searchParams.get("date") || "",
    priceMax: 0,
    sortBy: "relevance",
  });
  const [selectedAreas, setSelectedAreas] = useState<string[]>(initialAreas);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedEventType, setSelectedEventType] = useState(initialEventType);
  const [recentlyViewed, setRecentlyViewed] = useState<RecentView[]>([]);
  const [showFilterDrawer, setShowFilterDrawer] = useState(false);
  const [showAreaDropdown, setShowAreaDropdown] = useState(false);
  const [showPriceDropdown, setShowPriceDropdown] = useState(false);
  const [showSortDropdown, setShowSortDropdown] = useState(false);
  const [page, setPage] = useState(1);

  useEffect(() => {
    setSelectedCategory(searchParams.get("category") || ALL_CATEGORIES);
    setSelectedEventType(
      searchParams.get("eventType") || getEventContext()?.eventType || undefined
    );
  }, [searchParams]);

  useEffect(() => {
    setRecentlyViewed(readRecentlyViewed());
    const date = searchParams.get("date") || "";
    const areas = (searchParams.get("areas") || "").split(",").filter(Boolean);
    const eventType = searchParams.get("eventType") || getEventContext()?.eventType;
    if (date || areas.length > 0 || eventType) {
      setEventContext({
        date,
        areas,
        ...(eventType ? { eventType } : {}),
      });
    }
  }, [searchParams]);

  useEffect(() => {
    if (filters.date || selectedAreas.length > 0 || selectedEventType) {
      setEventContext({
        date: filters.date,
        areas: selectedAreas,
        ...(selectedEventType ? { eventType: selectedEventType } : {}),
      });
    }
  }, [filters.date, selectedAreas, selectedEventType]);

  const filterBarRef = useRef<HTMLDivElement>(null);

  const closeAllDropdowns = () => {
    setShowAreaDropdown(false);
    setShowPriceDropdown(false);
    setShowSortDropdown(false);
  };

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (filterBarRef.current && !filterBarRef.current.contains(e.target as Node)) {
        closeAllDropdowns();
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAllDropdowns();
    };
    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKey);
    };
  }, []);

  const handleCategoryChange = (categoryId: string) => {
    setSelectedCategory(categoryId);
    setPage(1);
    const params = new URLSearchParams(searchParams.toString());
    if (categoryId === ALL_CATEGORIES) {
      params.delete("category");
    } else {
      params.set("category", categoryId);
    }
    params.delete("page");
    router.push(`/search?${params.toString()}`);
  };

  const { saved: savedList } = useSaved();
  const { suppliers, total, totalPages, areaFallback, isLoading } = useSuppliers(
    {
      areas: selectedAreas.length > 0 ? selectedAreas : undefined,
      date: filters.date || undefined,
      category: selectedCategory !== ALL_CATEGORIES ? selectedCategory : undefined,
      eventType: selectedEventType,
      priceMax: filters.priceMax || undefined,
      sortBy: filters.sortBy,
      page,
    },
    initialData
  );

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const savedIds = new Set(savedList.map((s: any) => s.id));

  const activeFilterCount = [
    selectedAreas.length > 0,
    !!filters.date,
    filters.priceMax > 0,
  ].filter(Boolean).length;

  const clearFilter = (key: keyof Filters) => {
    const defaults: Record<keyof Filters, string | number> = { date: "", priceMax: 0, sortBy: "relevance" };
    setFilters((f) => ({ ...f, [key]: defaults[key] }));
  };

  const resetAllFilters = () => {
    setFilters({ date: "", priceMax: 0, sortBy: "relevance" });
    setSelectedAreas([]);
    setSelectedCategory(ALL_CATEGORIES);
    setSelectedEventType(undefined);
    setPage(1);
    router.push("/search");
  };

  const SORT_LABELS: Record<Filters["sortBy"], string> = {
    relevance: "רלוונטיות",
    priceAsc: "מחיר עולה",
    priceDesc: "מחיר יורד",
  };

  const selectedAreaLabels = selectedAreas.map(regionLabel);
  const locationLabel =
    selectedAreas.length > 0 ? `באזור ${selectedAreaLabels.join(", ")}` : "בכל הארץ";
  const locationDisplay = selectedAreas.length > 0 ? selectedAreaLabels.join(", ") : "";

  const CATEGORY_IDS = [
    ALL_CATEGORIES,
    "PHOTOGRAPHER",
    "VIDEOGRAPHER",
    "BRIDAL_SUITE",
    "DJ",
    "CATERING",
    "VENUE",
    "HAIR_STYLIST",
    "MAKEUP_ARTIST",
    "PHOTO_BOOTH",
    "EVENT_PRODUCER",
  ];

  const chip = (active: boolean) =>
    cn(
      "inline-flex h-11 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-4 text-sm font-semibold",
      active
        ? "border-primary-strong bg-primary-strong text-white"
        : "border-border-strong/70 bg-white text-text-main hover:border-primary-strong/60 hover:bg-primary-wash"
    );
  const option = (active: boolean) =>
    cn(
      "flex min-h-11 items-center justify-center rounded-xl border px-2 text-center text-sm font-semibold",
      active
        ? "border-primary-strong bg-primary-strong text-white"
        : "border-border-strong/70 bg-white text-text-main hover:border-primary-strong/60 hover:bg-primary-wash"
    );
  const popover =
    "pop-in absolute top-full z-50 mt-2 rounded-2xl border border-border bg-white shadow-[var(--shadow-dropdown)]";
  const formatMax = (price: number) => `עד ₪${price.toLocaleString("he-IL")}`;

  return (
    <div className="min-h-screen bg-surface pb-24 sm:pb-0">
      {/* ── Title ── */}
      <div className="mx-auto max-w-6xl px-5 pt-7 sm:px-6 sm:pt-10">
        <h1 className="rise text-3xl font-bold text-text-main sm:text-4xl">
          {selectedCategory === ALL_CATEGORIES ? "כל הספקים" : CATEGORY_LABELS[selectedCategory]}
        </h1>
        <div className="rise mt-2 min-h-6" style={{ "--i": 1 } as React.CSSProperties}>
          {isLoading ? (
            <div className="skeleton-shimmer h-5 w-44 rounded-full" />
          ) : (
            <p className="text-text-muted">
              נמצאו <span className="tnum font-bold text-text-main">{total}</span> ספקים {locationLabel}
            </p>
          )}
        </div>
      </div>

      {/* ── Categories + filters ── */}
      <div className="sticky top-0 z-30 mt-5 border-y border-border bg-surface/90 backdrop-blur-md sm:top-16">
        <div
          role="tablist"
          aria-label="קטגוריות"
          className="no-scrollbar mx-auto flex max-w-6xl items-center gap-1 overflow-x-auto px-3 sm:px-4"
        >
          {CATEGORY_IDS.map((id) => {
            const active = selectedCategory === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                data-no-press
                onClick={() => handleCategoryChange(id)}
                className={cn(
                  "relative h-12 shrink-0 whitespace-nowrap px-3 text-sm",
                  active ? "font-bold text-text-main" : "font-medium text-text-muted hover:text-text-main"
                )}
              >
                {id === ALL_CATEGORIES ? "כל הספקים" : CATEGORY_LABELS[id]}
                <span
                  aria-hidden
                  className={cn(
                    "absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-primary-strong transition-opacity duration-200",
                    active ? "opacity-100" : "opacity-0"
                  )}
                />
              </button>
            );
          })}
        </div>

        <div ref={filterBarRef} className="mx-auto max-w-6xl border-t border-border/70 px-5 py-2.5 sm:px-6">
          {/* Mobile row: filter button + active chips (scrollable) */}
          <div className="no-scrollbar -mx-5 flex items-center gap-2 overflow-x-auto px-5 sm:hidden">
            <button onClick={() => setShowFilterDrawer(true)} className={chip(false)}>
              <SlidersHorizontal className="h-4 w-4" />
              פילטרים
              {activeFilterCount > 0 && (
                <span className="tnum flex h-5 w-5 items-center justify-center rounded-full bg-primary-strong text-xs text-white">
                  {activeFilterCount}
                </span>
              )}
            </button>
            {selectedAreas.map((area) => (
              <button
                key={area}
                onClick={() => setSelectedAreas((prev) => prev.filter((a) => a !== area))}
                aria-label={`הסירו את האזור ${regionLabel(area)}`}
                className={chip(true)}
              >
                {regionLabel(area)}
                <X className="h-3.5 w-3.5" />
              </button>
            ))}
          </div>

          {/* Desktop filters — no overflow so dropdowns can extend below */}
          <div className="hidden items-center gap-2.5 sm:flex">
            {/* Area */}
            <div className="relative">
              <button
                aria-expanded={showAreaDropdown}
                onClick={() => { const next = !showAreaDropdown; closeAllDropdowns(); setShowAreaDropdown(next); }}
                className={cn(chip(!!locationDisplay), "max-w-[240px]")}
              >
                <span className="truncate">{locationDisplay || "כל האזורים"}</span>
                {locationDisplay ? (
                  <X
                    className="h-3.5 w-3.5 shrink-0"
                    onClick={(e) => { e.stopPropagation(); setSelectedAreas([]); }}
                  />
                ) : (
                  <ChevronDown className={cn("h-3.5 w-3.5 shrink-0 transition-transform duration-200", showAreaDropdown && "rotate-180")} />
                )}
              </button>
              {showAreaDropdown && (
                <div className={cn(popover, "start-0 w-[21rem] p-4")}>
                  <p className="mb-3 text-sm font-semibold text-text-main">בחרו אזורים</p>
                  <div className="grid grid-cols-3 gap-2">
                    {REGIONS.map(({ id, label }) => {
                      const selected = selectedAreas.includes(id);
                      return (
                        <button
                          key={id}
                          aria-pressed={selected}
                          onClick={() => setSelectedAreas((prev) =>
                            prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
                          )}
                          className={option(selected)}
                        >
                          {label}
                        </button>
                      );
                    })}
                  </div>
                  {selectedAreas.length > 0 && (
                    <button
                      onClick={() => { setSelectedAreas([]); setShowAreaDropdown(false); }}
                      className="mt-2 flex h-10 w-full items-center justify-center rounded-full text-sm font-semibold text-text-muted hover:bg-primary-wash hover:text-primary-strong"
                    >
                      נקו בחירה
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Date */}
            <DatePickerField
              variant="chip"
              clearable
              value={filters.date}
              onChange={(date) => setFilters((f) => ({ ...f, date }))}
              placeholder="תאריך האירוע"
              modalTitle="מתי האירוע?"
            />

            {/* Price */}
            <div className="relative">
              <button
                aria-expanded={showPriceDropdown}
                onClick={() => { const next = !showPriceDropdown; closeAllDropdowns(); setShowPriceDropdown(next); }}
                className={cn(chip(filters.priceMax > 0), "tnum")}
              >
                {filters.priceMax > 0 ? formatMax(filters.priceMax) : "מחיר"}
                {filters.priceMax > 0 ? (
                  <X className="h-3.5 w-3.5" onClick={(e) => { e.stopPropagation(); clearFilter("priceMax"); }} />
                ) : (
                  <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-200", showPriceDropdown && "rotate-180")} />
                )}
              </button>
              {showPriceDropdown && (
                <div className={cn(popover, "start-0 min-w-[13rem] p-1.5")}>
                  <p className="px-3 pb-1 pt-2 text-sm font-semibold text-text-main">מחיר מקסימלי</p>
                  {[3000, 5000, 8000, 12000].map((price) => (
                    <button
                      key={price}
                      data-no-press
                      className="tnum flex min-h-11 w-full items-center rounded-lg px-3 text-start text-sm font-medium text-text-main hover:bg-primary-wash"
                      onClick={() => { setFilters((f) => ({ ...f, priceMax: price })); setShowPriceDropdown(false); }}
                    >
                      {formatMax(price)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="flex-1" />

            {/* Sort */}
            <div className="relative">
              <button
                aria-expanded={showSortDropdown}
                onClick={() => { const next = !showSortDropdown; closeAllDropdowns(); setShowSortDropdown(next); }}
                className={chip(false)}
              >
                <span className="font-medium text-text-muted">מיון:</span> {SORT_LABELS[filters.sortBy]}
                <ChevronDown className={cn("h-3.5 w-3.5 transition-transform duration-200", showSortDropdown && "rotate-180")} />
              </button>
              {showSortDropdown && (
                <div className={cn(popover, "end-0 min-w-[11rem] p-1.5")}>
                  {(Object.keys(SORT_LABELS) as Filters["sortBy"][]).map((key) => (
                    <button
                      key={key}
                      data-no-press
                      className={cn(
                        "flex min-h-11 w-full items-center justify-between gap-3 rounded-lg px-3 text-start text-sm hover:bg-primary-wash",
                        filters.sortBy === key ? "font-bold text-primary-strong" : "font-medium text-text-main"
                      )}
                      onClick={() => { setFilters((f) => ({ ...f, sortBy: key })); setShowSortDropdown(false); }}
                    >
                      {SORT_LABELS[key]}
                      {filters.sortBy === key && <Check className="h-4 w-4" />}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* ── Recently Viewed ── */}
      {recentlyViewed.length > 0 && (
        <div className="mx-auto max-w-6xl px-5 pt-6 sm:px-6">
          <div className="mb-2 flex items-center justify-between">
            <h2 className="font-sans text-sm font-semibold tracking-normal text-text-muted">צפיתם לאחרונה</h2>
            <button
              onClick={() => { localStorage.removeItem(RECENTLY_VIEWED_KEY); setRecentlyViewed([]); }}
              className="-me-2 inline-flex h-10 items-center rounded-full px-2 text-sm font-medium text-text-muted hover:text-text-main"
            >
              נקו
            </button>
          </div>
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:mx-0 sm:px-0">
            {recentlyViewed.map(({ slug, name }) => (
              <Link
                key={slug}
                href={`/suppliers/${slug}`}
                className="pressable inline-flex h-10 shrink-0 items-center rounded-full border border-border bg-white px-4 text-sm font-medium text-text-main hover:border-primary-strong/60 hover:bg-primary-wash"
              >
                {name}
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* ── Results ── */}
      <div className="mx-auto max-w-6xl px-5 py-8 sm:px-6 sm:py-10">
        {!isLoading && areaFallback && selectedAreas.length > 0 && (
          <p className="mb-6 flex items-start gap-2 rounded-xl border border-warning/20 bg-warning-light px-4 py-3 text-sm text-warning">
            <Info className="mt-0.5 h-4 w-4 shrink-0" />
            <span>לא נמצאו ספקים באזור {selectedAreaLabels.join(", ")}. מציגים את כל הספקים הזמינים</span>
          </p>
        )}

        {/* Grid */}
        {isLoading ? (
          <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <SupplierCardSkeleton key={i} />
            ))}
          </div>
        ) : suppliers.length === 0 ? (
          <EmptyState
            emoji="🔎"
            title="לא מצאנו ספקים לחיפוש הזה"
            description={
              activeFilterCount > 0 || selectedCategory !== ALL_CATEGORIES
                ? "נסו לשנות תאריך, אזור או קטגוריה, או נקו את כל הפילטרים"
                : "נסו שוב מאוחר יותר או הרחיבו את החיפוש"
            }
            ctaLabel="נקו פילטרים"
            onCta={resetAllFilters}
          />
        ) : (
          <>
            <div className="grid grid-cols-1 gap-x-6 gap-y-9 sm:grid-cols-2 sm:gap-y-10 lg:grid-cols-3 xl:grid-cols-4">
              {suppliers.map((supplier: NormalizedSupplier) => (
                <SupplierCard
                  key={supplier.id}
                  id={supplier.id}
                  slug={supplier.slug}
                  name={supplier.name}
                  city={supplier.city}
                  profilePhoto={supplier.profilePhoto}
                  coverPhoto={supplier.coverPhoto}
                  rating={supplier.rating}
                  ratingCount={supplier.ratingCount}
                  priceFrom={supplier.priceFrom}
                  priceTo={supplier.priceTo}
                  category={supplier.category}
                  isAvailable={supplier.isAvailable}
                  isSaved={savedIds.has(supplier.id)}
                />
              ))}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <nav aria-label="עמודים" className="mt-12 flex items-center justify-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                >
                  הקודם
                </Button>
                <span className="tnum px-4 text-sm font-medium text-text-muted" dir="ltr">
                  {page} / {totalPages}
                </span>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={page === totalPages}
                  onClick={() => setPage((p) => p + 1)}
                >
                  הבא
                </Button>
              </nav>
            )}
          </>
        )}
      </div>

      {/* ── Mobile filter drawer ── */}
      <Modal
        open={showFilterDrawer}
        onClose={() => setShowFilterDrawer(false)}
        title="פילטרים"
      >
        <div className="space-y-6 pb-2">
          {/* Date mobile */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-text-main">תאריך האירוע</label>
            <DatePickerField
              clearable
              value={filters.date}
              onChange={(date) => setFilters((f) => ({ ...f, date }))}
              placeholder="בחרו תאריך"
              modalTitle="מתי האירוע?"
            />
          </div>

          {/* Area mobile */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-text-main">אזור</label>
            <div className="grid grid-cols-3 gap-2">
              {REGIONS.map(({ id, label }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={selectedAreas.includes(id)}
                  onClick={() => setSelectedAreas((prev) =>
                    prev.includes(id) ? prev.filter((a) => a !== id) : [...prev, id]
                  )}
                  className={option(selectedAreas.includes(id))}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Price mobile */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-text-main">מחיר מקסימלי</label>
            <div className="grid grid-cols-2 gap-2">
              {[3000, 5000, 8000, 12000].map((price) => (
                <button
                  key={price}
                  aria-pressed={filters.priceMax === price}
                  onClick={() => setFilters((f) => ({ ...f, priceMax: price }))}
                  className={cn(option(filters.priceMax === price), "tnum")}
                >
                  {formatMax(price)}
                </button>
              ))}
            </div>
          </div>

          {/* Sort mobile */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-text-main">מיון</label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(SORT_LABELS) as Filters["sortBy"][]).map((key) => (
                <button
                  key={key}
                  aria-pressed={filters.sortBy === key}
                  onClick={() => setFilters((f) => ({ ...f, sortBy: key }))}
                  className={option(filters.sortBy === key)}
                >
                  {SORT_LABELS[key]}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3 pt-2">
            <Button
              variant="secondary"
              fullWidth
              onClick={() => {
                setFilters({ date: "", priceMax: 0, sortBy: "relevance" });
                setSelectedAreas([]);
              }}
            >
              נקו הכל
            </Button>
            <Button fullWidth onClick={() => setShowFilterDrawer(false)}>
              הצגת תוצאות
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function SearchClient({ initialData }: { initialData?: InitialData }) {
  return (
    <Suspense fallback={
      <div role="status" className="flex min-h-screen items-center justify-center bg-surface text-text-muted">
        <Loader2 className="h-6 w-6 animate-spin" aria-label="טוען" />
      </div>
    }>
      <SearchContent initialData={initialData} />
    </Suspense>
  );
}
