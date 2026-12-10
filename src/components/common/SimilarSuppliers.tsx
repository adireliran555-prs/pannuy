"use client";

import Link from "next/link";
import { useSuppliers, NormalizedSupplier } from "@/hooks/useSuppliers";
import SupplierCard from "./SupplierCard";
import { SupplierCardSkeleton } from "@/components/ui/Skeleton";
import { ArrowLeft } from "lucide-react";

interface SimilarSuppliersProps {
  currentSupplierId: string;
  category: string;
}

export default function SimilarSuppliers({ currentSupplierId, category }: SimilarSuppliersProps) {
  const { suppliers, isLoading } = useSuppliers({ category, limit: 7 });

  const similar = (suppliers as NormalizedSupplier[]).filter((s) => s.id !== currentSupplierId).slice(0, 3);

  if (!isLoading && similar.length === 0) return null;

  return (
    <section className="border-t border-border bg-white px-5 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="mb-8 flex items-end justify-between gap-6">
          <h2 className="text-2xl font-bold text-text-main sm:text-3xl">ספקים דומים</h2>
          <Link
            href="/search"
            className="group inline-flex min-h-11 shrink-0 items-center gap-1.5 text-sm font-bold text-primary-strong hover:text-primary-dark"
          >
            ראו הכל
            <ArrowLeft className="h-4 w-4 transition-[translate] duration-200 group-hover:-translate-x-1" />
          </Link>
        </div>
        <div className="no-scrollbar -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-3 sm:gap-6 sm:overflow-visible sm:px-0">
          {isLoading
            ? [1, 2, 3].map((i) => (
                <div key={i} className="w-[72vw] max-w-[18rem] shrink-0 sm:w-auto sm:max-w-none">
                  <SupplierCardSkeleton />
                </div>
              ))
            : similar.map((s) => (
                <SupplierCard
                  key={s.id}
                  id={s.id}
                  slug={s.slug}
                  name={s.name}
                  city={s.city}
                  profilePhoto={s.profilePhoto}
                  coverPhoto={s.coverPhoto}
                  rating={s.rating}
                  ratingCount={s.ratingCount}
                  priceFrom={s.priceFrom}
                  priceTo={s.priceTo}
                  category={s.category}
                  className="w-[72vw] max-w-[18rem] shrink-0 snap-start sm:w-auto sm:max-w-none"
                />
              ))}
        </div>
      </div>
    </section>
  );
}
