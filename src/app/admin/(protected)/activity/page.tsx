import prisma from "@/lib/prisma";
import AdminLayout from "@/components/common/AdminLayout";
import { formatRelativeHebrew } from "@/lib/utils";
import { AdminEmpty, AdminPageHeader } from "../_ui";
import { Eye, UserPlus, Briefcase, CalendarCheck, Star, Bookmark } from "lucide-react";

export const dynamic = "force-dynamic";

type Event = {
  kind: "customer_signup" | "supplier_signup" | "meeting" | "review" | "save" | "view";
  text: string;
  at: Date;
};

export default async function AdminActivityPage() {
  const since = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);

  // $transaction runs all queries serially on a single pooler connection.
  // Promise.all here would fan out to 6 connections per request and trip the
  // Supabase pooler limit (15) under any concurrency.
  const [customers, suppliers, meetings, reviews, saves, views] = await prisma.$transaction([
    prisma.user.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, weddingArea: true, createdAt: true },
      take: 50,
    }),
    prisma.supplier.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      select: { id: true, name: true, category: true, createdAt: true },
      take: 50,
    }),
    prisma.meeting.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { name: true } }, supplier: { select: { name: true } } },
      take: 50,
    }),
    prisma.review.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { name: true } }, supplier: { select: { name: true } } },
      take: 50,
    }),
    prisma.savedSupplier.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { name: true } }, supplier: { select: { name: true } } },
      take: 50,
    }),
    prisma.profileView.findMany({
      where: { createdAt: { gte: since } },
      orderBy: { createdAt: "desc" },
      include: { customer: { select: { name: true } }, supplier: { select: { name: true } } },
      take: 50,
    }),
  ]);

  const events: Event[] = [
    ...customers.map<Event>((c) => ({
      kind: "customer_signup",
      text: `לקוח חדש: ${c.name}${c.weddingArea ? ` (${c.weddingArea})` : ""}`,
      at: c.createdAt,
    })),
    ...suppliers.map<Event>((s) => ({
      kind: "supplier_signup",
      text: `ספק חדש נרשם: ${s.name}`,
      at: s.createdAt,
    })),
    ...meetings.map<Event>((m) => ({
      kind: "meeting",
      text: `${m.customer?.name} ביקש פגישה עם ${m.supplier?.name} (${m.status})`,
      at: m.createdAt,
    })),
    ...reviews.map<Event>((r) => ({
      kind: "review",
      text: `${r.customer?.name} כתב ביקורת על ${r.supplier?.name}`,
      at: r.createdAt,
    })),
    ...saves.map<Event>((s) => ({
      kind: "save",
      text: `${s.customer?.name} שמר את ${s.supplier?.name}`,
      at: s.createdAt,
    })),
    ...views.map<Event>((v) => ({
      kind: "view",
      text: v.customer?.name
        ? `${v.customer.name} צפה בפרופיל ${v.supplier?.name}`
        : `אורח צפה בפרופיל ${v.supplier?.name}`,
      at: v.createdAt,
    })),
  ]
    .sort((a, b) => b.at.getTime() - a.at.getTime())
    .slice(0, 200);

  const ICONS = {
    customer_signup: UserPlus,
    supplier_signup: Briefcase,
    meeting: CalendarCheck,
    review: Star,
    save: Bookmark,
    view: Eye,
  };

  return (
    <AdminLayout>
      <AdminPageHeader title="פעילות" context={`${events.length} אירועים אחרונים (30 ימים)`} />

      {events.length === 0 ? (
        <AdminEmpty>אין פעילות עדיין</AdminEmpty>
      ) : (
        <ul className="overflow-hidden rounded-2xl border border-border bg-white">
          {events.map((e, i) => {
            const Icon = ICONS[e.kind];
            return (
              <li
                key={i}
                className="flex items-center gap-3 border-b border-border/70 px-4 py-2.5 last:border-b-0 hover:bg-primary-wash/60 sm:px-5"
              >
                <Icon className="h-4 w-4 shrink-0 text-primary-strong" strokeWidth={1.75} aria-hidden />
                <div className="min-w-0 flex-1 text-sm text-text-main">{e.text}</div>
                <div className="tnum whitespace-nowrap text-xs text-text-muted">
                  {formatRelativeHebrew(e.at)}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </AdminLayout>
  );
}
