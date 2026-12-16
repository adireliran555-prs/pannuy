"use client";

import Link from "next/link";
import { Heart, MapPin, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatPrice } from "@/lib/utils";
import { CATEGORY_LABELS_SINGULAR } from "@/lib/categories";
import Stars from "@/components/ui/Stars";
import { cld, CLD_CARD_TALL } from "@/lib/cloudinary-image";
import { useEffect, useState } from "react";
import { useSWRConfig } from "swr";
import { useRouter } from "next/navigation";

interface SupplierCardProps {
  id: string;
  slug: string;
  name: string;
  city: string;
  profilePhoto: string;
  coverPhoto?: string;
  rating?: number;
  ratingCount?: number;
  priceFrom: number;
  priceTo?: number;
  category: string;
  isAvailable?: boolean;
  isVerified?: boolean;
  isSaved?: boolean;
  onSave?: (id: string, saved: boolean) => void;
  className?: string;
}

export default function SupplierCard({
  id,
  slug,
  name,
  city,
  profilePhoto,
  coverPhoto,
  rating = 0,
  ratingCount = 0,
  priceFrom,
  priceTo,
  category,
  isAvailable,
  isVerified,
  isSaved: initialSaved = false,
  onSave,
  className,
}: SupplierCardProps) {
  const [saved, setSaved] = useState(initialSaved);
  const [heartAnimating, setHeartAnimating] = useState(false);
  const [saving, setSaving] = useState(false);

  // Keep in sync when the real saved state loads/changes from the parent.
  useEffect(() => {
    setSaved(initialSaved);
  }, [initialSaved]);
  const { mutate } = useSWRConfig();
  const router = useRouter();

  const handleSave = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (saving) return;

    const newSaved = !saved;
    setSaved(newSaved);
    setHeartAnimating(true);
    setTimeout(() => setHeartAnimating(false), 300);
    setSaving(true);

    try {
      const res = newSaved
        ? await fetch("/api/saved", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ supplierId: id }),
          })
        : await fetch(`/api/saved/${id}`, { method: "DELETE" });

      if (!res.ok) {
        if (res.status === 401) {
          // Saving requires a logged-in customer — send them to log in.
          router.push("/start");
          return;
        }
        throw new Error("save failed");
      }

      // Refresh the saved list wherever it's mounted (e.g. the saved page).
      mutate("/api/saved");
      onSave?.(id, newSaved);
    } catch {
      // Revert optimistic toggle on failure.
      setSaved(!newSaved);
    } finally {
      setSaving(false);
    }
  };

  const photo = coverPhoto || profilePhoto;

  return (
    <Link
      href={`/suppliers/${slug}`}
      className={cn("group block rounded-2xl outline-offset-4", className)}
    >
      {/* Photo leads */}
      <div className="photo-zoom relative aspect-[4/5] rounded-2xl bg-primary-light shadow-[var(--shadow-card)] transition-shadow duration-300 group-hover:shadow-[var(--shadow-card-hover)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={cld(photo, CLD_CARD_TALL)}
          alt={`${name} - ${CATEGORY_LABELS_SINGULAR[category] ?? category}`}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-ink/75 via-ink/10 to-transparent" />

        {/* Save */}
        <button
          onClick={handleSave}
          aria-label={saved ? "הסירו מהשמורים" : "שמרו"}
          aria-pressed={saved}
          className="absolute top-2 start-2 flex h-11 w-11 items-center justify-center rounded-full bg-white/95 shadow-[var(--shadow-card)] hover:bg-white"
        >
          <Heart
            className={cn(
              "h-[18px] w-[18px] transition-colors duration-200",
              heartAnimating && "heart-pop",
              saved ? "fill-[#C2413B] stroke-[#C2413B]" : "stroke-ink"
            )}
          />
        </button>

        {/* Availability */}
        {isAvailable !== undefined && (
          <div className="absolute top-3 end-3">
            {isAvailable ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-success px-2.5 py-1 text-xs font-bold text-white">
                <CheckCircle className="h-3 w-3" />
                פנוי
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full bg-ink/80 px-2.5 py-1 text-xs font-semibold text-white">
                לא פנוי
              </span>
            )}
          </div>
        )}

        {/* Name over the photo */}
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <p className="text-xs font-medium text-white/80">
            {CATEGORY_LABELS_SINGULAR[category] ?? category}
            {isVerified && <span className="text-white/60"> · מהטופ של ישראל</span>}
          </p>
          <h3 className="font-display mt-0.5 text-xl font-bold leading-tight">{name}</h3>
        </div>
      </div>

      {/* Facts */}
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1.5 px-1 pt-3">
        <div className="min-w-0 space-y-1">
          {city && (
            <div className="flex items-center gap-1 text-sm text-text-muted">
              <MapPin className="h-3.5 w-3.5 shrink-0" />
              <span className="truncate">{city}</span>
            </div>
          )}
          {ratingCount > 0 && <Stars rating={rating} count={ratingCount} size="sm" />}
        </div>
        {priceFrom > 0 && (
          <div className="shrink-0 text-end leading-tight">
            <span className="block text-xs text-text-muted">החל מ־</span>
            <span className="tnum font-bold text-text-main">{formatPrice(priceFrom)}</span>
            {priceTo ? (
              <span className="tnum block text-xs text-text-muted">עד {formatPrice(priceTo)}</span>
            ) : null}
          </div>
        )}
      </div>
    </Link>
  );
}
