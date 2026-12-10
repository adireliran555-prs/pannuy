import prisma from "@/lib/prisma";
import AdminLayout from "@/components/common/AdminLayout";
import ImpersonateButton from "@/components/common/ImpersonateButton";
import { formatRelativeHebrew } from "@/lib/utils";
import { AdminEmpty, AdminPageHeader, AdminTable, TD, TH, TR } from "../_ui";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const customers = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    select: {
      id: true,
      name: true,
      phone: true,
      weddingDate: true,
      weddingArea: true,
      createdAt: true,
      _count: { select: { meetings: true, saved: true, reviews: true } },
    },
  });

  return (
    <AdminLayout>
      <AdminPageHeader title="לקוחות" context={`${customers.length} לקוחות אחרונים (200 אחרונים)`} />

      {customers.length === 0 ? (
        <AdminEmpty>אין לקוחות עדיין</AdminEmpty>
      ) : (
        <AdminTable minWidth="min-w-[880px]">
          <thead>
            <tr>
              <th className={TH}>שם</th>
              <th className={TH}>טלפון</th>
              <th className={TH}>תאריך האירוע</th>
              <th className={TH}>אזור</th>
              <th className={TH}>פגישות</th>
              <th className={TH}>שמורים</th>
              <th className={TH}>ביקורות</th>
              <th className={TH}>תאריך הרשמה</th>
              <th className={TH}><span className="sr-only">פעולות</span></th>
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className={TR}>
                <td className={`${TD} font-semibold text-text-main`}>{c.name}</td>
                <td className={`${TD} text-text-muted`}>
                  <span dir="ltr">{c.phone}</span>
                </td>
                <td className={`${TD} whitespace-nowrap text-text-muted`}>
                  {c.weddingDate
                    ? c.weddingDate.toLocaleDateString("he-IL", { day: "numeric", month: "short", year: "numeric" })
                    : "—"}
                </td>
                <td className={`${TD} text-text-muted`}>{c.weddingArea ?? "—"}</td>
                <td className={`${TD} text-text-main`}>{c._count.meetings}</td>
                <td className={`${TD} text-text-main`}>{c._count.saved}</td>
                <td className={`${TD} text-text-main`}>{c._count.reviews}</td>
                <td className={`${TD} whitespace-nowrap text-xs text-text-muted`}>
                  {formatRelativeHebrew(c.createdAt)}
                </td>
                <td className={`${TD} text-end`}>
                  <ImpersonateButton kind="customer" id={c.id} label="צפו כלקוח" />
                </td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      )}
    </AdminLayout>
  );
}
