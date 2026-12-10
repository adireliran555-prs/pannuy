import prisma from "@/lib/prisma";
import AdminLayout from "@/components/common/AdminLayout";
import ReferralsTable from "./ReferralsTable";
import { AdminPageHeader } from "../_ui";
import { ReferralStatus } from "@prisma/client";

export const dynamic = "force-dynamic";

export default async function AdminReferralsPage() {
  const referrals = await prisma.referral.findMany({
    orderBy: { createdAt: "desc" },
    take: 500,
    select: {
      id: true,
      status: true,
      channel: true,
      followUpCount: true,
      createdAt: true,
      lastFollowUpAt: true,
      customerConfirmedAt: true,
      adminNotes: true,
      meetingId: true,
      customerId: true,
      supplierId: true,
      customer: { select: { name: true, phone: true } },
      supplier: { select: { name: true, slug: true } },
    },
  });

  const rows = referrals.map((r) => ({
    id: r.id,
    status: r.status,
    channel: r.channel,
    followUpCount: r.followUpCount,
    createdAt: r.createdAt.toISOString(),
    customerName: r.customer?.name ?? "—",
    customerPhone: r.customer?.phone ?? "",
    supplierName: r.supplier?.name ?? "—",
    supplierSlug: r.supplier?.slug ?? "",
    hasMeeting: Boolean(r.meetingId),
    adminNotes: r.adminNotes ?? "",
    customerId: r.customerId,
    supplierId: r.supplierId,
  }));

  const count = (s: ReferralStatus) => rows.filter((r) => r.status === s).length;
  const needsCall = count(ReferralStatus.NO_ANSWER);

  const stats = [
    { label: "סה״כ הפניות", value: rows.length },
    { label: "חדשות", value: count(ReferralStatus.NEW) },
    { label: "ממתינות לתשובה", value: count(ReferralStatus.AWAITING_REPLY) },
    { label: "נוצר קשר", value: count(ReferralStatus.CONNECTED) },
    { label: "להתקשר", value: needsCall },
    { label: "הומרו", value: count(ReferralStatus.CONVERTED) },
  ];

  return (
    <AdminLayout>
      <AdminPageHeader
        title="הפניות (Leads)"
        context="מעקב אחר כל הפנייה שאנחנו עושים, מהקשר הראשון ועד התוצאה."
      />

      <dl className="mb-6 grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-white sm:grid-cols-3 lg:grid-cols-6">
        {stats.map((s) => (
          <div key={s.label} className="-mb-px -me-px border-b border-e border-border/70 px-4 py-4">
            <dt className="text-xs text-text-muted">{s.label}</dt>
            <dd className="font-display tnum mt-1 text-2xl font-bold text-text-main">{s.value}</dd>
          </div>
        ))}
      </dl>

      <ReferralsTable initialRows={rows} />
    </AdminLayout>
  );
}
