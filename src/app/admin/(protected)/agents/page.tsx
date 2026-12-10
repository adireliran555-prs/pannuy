import prisma from "@/lib/prisma";
import AdminLayout from "@/components/common/AdminLayout";
import AgentsTable from "./AgentsTable";
import { AdminPageHeader } from "../_ui";

export const dynamic = "force-dynamic";

export default async function AdminAgentsPage() {
  const agents = await prisma.agent.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true, name: true, phone: true, referralCode: true, isActive: true, createdAt: true,
      _count: { select: { referredCustomers: true, referredSuppliers: true } },
      earnings: { select: { amountIls: true, status: true } },
    },
  });

  const rows = agents.map((a) => {
    const sum = (s: string) => a.earnings.filter((e) => e.status === s).reduce((t, e) => t + e.amountIls, 0);
    return {
      id: a.id, name: a.name, phone: a.phone, referralCode: a.referralCode, isActive: a.isActive,
      createdAt: a.createdAt.toISOString(),
      referredCustomers: a._count.referredCustomers, referredSuppliers: a._count.referredSuppliers,
      pending: sum("PENDING"), confirmed: sum("CONFIRMED"), paid: sum("PAID"),
    };
  });

  return (
    <AdminLayout>
      <AdminPageHeader title="סוכנים" context={`${rows.length} סוכנים רשומים`} />
      <AgentsTable initialRows={rows} />
    </AdminLayout>
  );
}
