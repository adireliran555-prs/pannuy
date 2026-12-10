import prisma from "@/lib/prisma";
import AdminLayout from "@/components/common/AdminLayout";
import { formatRelativeHebrew } from "@/lib/utils";
import Badge from "@/components/ui/Badge";
import { AdminEmpty, AdminPageHeader, AdminTable, TD, TH, TR } from "../_ui";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "ממתין",
  CONFIRMED: "מאושר",
  REJECTED: "נדחה",
  CANCELLED: "בוטל",
  COMPLETED: "הסתיים",
};

const STATUS_VARIANT: Record<string, "warning" | "success" | "error" | "default" | "info"> = {
  PENDING: "warning",
  CONFIRMED: "success",
  REJECTED: "error",
  CANCELLED: "default",
  COMPLETED: "info",
};

export default async function AdminMeetingsPage() {
  const meetings = await prisma.meeting.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      customer: { select: { name: true, phone: true } },
      supplier: { select: { name: true, slug: true } },
    },
  });

  return (
    <AdminLayout>
      <AdminPageHeader title="פגישות" context="200 פגישות אחרונות" />

      {meetings.length === 0 ? (
        <AdminEmpty>אין פגישות עדיין</AdminEmpty>
      ) : (
        <AdminTable minWidth="min-w-[820px]">
          <thead>
            <tr>
              <th className={TH}>לקוח</th>
              <th className={TH}>ספק</th>
              <th className={TH}>תאריך מבוקש</th>
              <th className={TH}>שעה</th>
              <th className={TH}>סטטוס</th>
              <th className={TH}>סוג</th>
              <th className={TH}>נוצרה</th>
            </tr>
          </thead>
          <tbody>
            {meetings.map((m) => (
              <tr key={m.id} className={TR}>
                <td className={TD}>
                  <div className="font-semibold text-text-main">{m.customer?.name}</div>
                  <div className="text-xs text-text-muted">
                    <span dir="ltr">{m.customer?.phone}</span>
                  </div>
                </td>
                <td className={`${TD} text-text-main`}>{m.supplier?.name}</td>
                <td className={`${TD} whitespace-nowrap text-text-muted`}>
                  {m.requestedDate.toLocaleDateString("he-IL", { day: "numeric", month: "short", year: "numeric" })}
                </td>
                <td className={`${TD} whitespace-nowrap text-text-muted`}>
                  <span dir="ltr">{m.startTime}–{m.endTime}</span>
                </td>
                <td className={TD}>
                  <Badge size="sm" variant={STATUS_VARIANT[m.status] ?? "default"}>
                    {STATUS_LABEL[m.status] ?? m.status}
                  </Badge>
                </td>
                <td className={`${TD} text-text-muted`}>{m.meetingType}</td>
                <td className={`${TD} whitespace-nowrap text-xs text-text-muted`}>
                  {formatRelativeHebrew(m.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      )}
    </AdminLayout>
  );
}
