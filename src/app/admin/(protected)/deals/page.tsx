import prisma from "@/lib/prisma";
import AdminLayout from "@/components/common/AdminLayout";
import DealsTable from "./DealsTable";
import { AdminPageHeader } from "../_ui";

export const dynamic = "force-dynamic";

export default async function AdminDealsPage() {
  const deals = await prisma.dealReport.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
    include: {
      supplier: { select: { name: true, phone: true, category: true } },
      customer: { select: { name: true, phone: true } },
    },
  });

  const rows = deals.map((d) => ({
    id: d.id,
    supplierName: d.supplier.name,
    supplierPhone: d.supplier.phone,
    category: d.supplier.category,
    customerName: d.customer?.name ?? d.customerName ?? null,
    customerPhone: d.customer?.phone ?? d.customerPhone ?? null,
    matched: !!d.customerId,
    referralId: d.referralId,
    eventDate: d.eventDate ? d.eventDate.toISOString().slice(0, 10) : null,
    amountIls: d.amountIls,
    commissionIls: d.commissionIls,
    status: d.status,
    note: d.note,
    createdAt: d.createdAt.toISOString(),
  }));

  return (
    <AdminLayout>
      <AdminPageHeader
        title="עסקאות שדווחו"
        context="עסקאות שספקים דיווחו עליהן ידנית (מחוץ לפגישות באתר). אמתו או סמנו כשנויות במחלוקת."
      />
      <DealsTable initialRows={rows} />
    </AdminLayout>
  );
}
