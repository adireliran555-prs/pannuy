import prisma from "@/lib/prisma";
import AdminLayout from "@/components/common/AdminLayout";
import SuppliersTable from "./SuppliersTable";
import { AdminPageHeader } from "../_ui";
import { CATEGORY_LABELS_SINGULAR } from "@/lib/categories";

export const dynamic = "force-dynamic";

export default async function AdminSuppliersPage() {
  const suppliers = await prisma.supplier.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      slug: true,
      name: true,
      phone: true,
      city: true,
      category: true,
      ratingAvg: true,
      ratingCount: true,
      isVerified: true,
      isActive: true,
      warningCount: true,
      highlights: true,
      createdAt: true,
      _count: { select: { meetings: true, profileViews: true, photos: { where: { piiScanStatus: { in: ["PENDING", "FLAGGED"] } } } } },
    },
  });

  const rows = suppliers.map((s) => ({
    id: s.id,
    slug: s.slug,
    name: s.name,
    phone: s.phone,
    city: s.city ?? "—",
    categoryLabel: CATEGORY_LABELS_SINGULAR[s.category] ?? s.category,
    rating: s.ratingAvg,
    ratingCount: s.ratingCount,
    isVerified: s.isVerified,
    isActive: s.isActive,
    warningCount: s.warningCount,
    highlights: s.highlights,
    createdAt: s.createdAt.toISOString(),
    meetings: s._count.meetings,
    views: s._count.profileViews,
    pendingPhotos: s._count.photos,
  }));

  return (
    <AdminLayout>
      <AdminPageHeader title="ספקים" context={`${suppliers.length} ספקים סה״כ`} />
      <SuppliersTable initialRows={rows} />
    </AdminLayout>
  );
}
