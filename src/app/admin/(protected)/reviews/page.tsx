import prisma from "@/lib/prisma";
import AdminLayout from "@/components/common/AdminLayout";
import { formatRelativeHebrew } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import Stars from "@/components/ui/Stars";
import { AdminEmpty, AdminPageHeader } from "../_ui";

export const dynamic = "force-dynamic";

export default async function AdminReviewsPage() {
  const reviews = await prisma.review.findMany({
    orderBy: { createdAt: "desc" },
    take: 100,
    include: {
      customer: { select: { name: true } },
      supplier: { select: { name: true, slug: true } },
    },
  });

  return (
    <AdminLayout>
      <AdminPageHeader title="ביקורות" context={`${reviews.length} ביקורות אחרונות`} />

      {reviews.length === 0 ? (
        <AdminEmpty>אין ביקורות עדיין</AdminEmpty>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-border bg-white">
          {reviews.map((r) => (
            <li key={r.id} className="border-b border-border/70 px-5 py-4 last:border-b-0">
              <div className="flex flex-wrap items-start justify-between gap-x-4 gap-y-2">
                <div className="min-w-0">
                  <div className="font-semibold text-text-main">{r.customer?.name}</div>
                  <div className="text-xs text-text-muted">על {r.supplier?.name}</div>
                </div>
                <div className="flex items-center gap-3">
                  <Stars rating={r.rating} size="sm" />
                  <Badge size="sm" variant={r.isVisible ? "success" : "error"}>
                    {r.isVisible ? "מוצגת" : "מוסתרת"}
                  </Badge>
                </div>
              </div>
              {r.textHe && (
                <p className="mt-2 max-w-3xl text-sm leading-relaxed text-text-main">{r.textHe}</p>
              )}
              <div className="tnum mt-2 text-xs text-text-muted">{formatRelativeHebrew(r.createdAt)}</div>
            </li>
          ))}
        </ul>
      )}
    </AdminLayout>
  );
}
