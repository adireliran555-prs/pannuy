import prisma from "@/lib/prisma";
import AdminLayout from "@/components/common/AdminLayout";
import { formatPrice, formatRelativeHebrew } from "@/lib/utils";
import PayoutActions from "./PayoutActions";
import Badge from "@/components/ui/Badge";
import { AdminEmpty, AdminPageHeader, AdminTable, TD, TH, TR } from "../_ui";

export const dynamic = "force-dynamic";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "ממתין",
  APPROVED: "אושר",
  PAID: "שולם",
  REJECTED: "נדחה",
};

const STATUS_VARIANT: Record<string, "warning" | "info" | "success" | "error"> = {
  PENDING: "warning",
  APPROVED: "info",
  PAID: "success",
  REJECTED: "error",
};

export default async function AdminPayoutsPage() {
  const payouts = await prisma.payoutRequest.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      amountIls: true,
      status: true,
      note: true,
      createdAt: true,
      processedAt: true,
      supplier: { select: { name: true } },
    },
  });

  const rows = payouts.map((p) => ({
    id: p.id,
    supplierName: p.supplier.name,
    amountIls: p.amountIls,
    status: p.status,
    note: p.note,
    createdAt: p.createdAt.toISOString(),
    processedAt: p.processedAt?.toISOString() ?? null,
  }));

  return (
    <AdminLayout>
      <AdminPageHeader title="משיכות" context={`${rows.length} בקשות משיכה סה״כ`} />

      {rows.length === 0 ? (
        <AdminEmpty>אין בקשות משיכה</AdminEmpty>
      ) : (
        <AdminTable minWidth="min-w-[760px]">
          <thead>
            <tr>
              <th className={TH}>ספק</th>
              <th className={TH}>סכום</th>
              <th className={TH}>סטטוס</th>
              <th className={TH}>נוצר</th>
              <th className={TH}>טופל</th>
              <th className={TH}><span className="sr-only">פעולות</span></th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className={TR}>
                <td className={TD}>
                  <div className="font-semibold text-text-main">{r.supplierName}</div>
                  {r.note && <div className="text-xs text-text-muted">{r.note}</div>}
                </td>
                <td className={`${TD} whitespace-nowrap font-bold text-text-main`}>
                  {formatPrice(r.amountIls)}
                </td>
                <td className={TD}>
                  <Badge size="sm" variant={STATUS_VARIANT[r.status] ?? "default"}>
                    {STATUS_LABEL[r.status] ?? r.status}
                  </Badge>
                </td>
                <td className={`${TD} whitespace-nowrap text-xs text-text-muted`}>
                  {formatRelativeHebrew(r.createdAt)}
                </td>
                <td className={`${TD} whitespace-nowrap text-xs text-text-muted`}>
                  {r.processedAt ? formatRelativeHebrew(r.processedAt) : "—"}
                </td>
                <td className={TD}>
                  <PayoutActions id={r.id} status={r.status} />
                </td>
              </tr>
            ))}
          </tbody>
        </AdminTable>
      )}
    </AdminLayout>
  );
}
