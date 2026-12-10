"use client";

import { useState } from "react";
import useSWR from "swr";
import { TrendingUp, TrendingDown } from "lucide-react";
import {
  ResponsiveContainer,
  Area,
  AreaChart,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  BarChart,
  Bar,
} from "recharts";
import AdminLayout from "@/components/common/AdminLayout";
import { cn } from "@/lib/utils";
import { CATEGORY_LABELS } from "@/lib/categories";
import { AdminPageHeader, chip } from "./_ui";

type Timeframe = "week" | "month" | "3months";
const TF_LABEL: Record<Timeframe, string> = {
  week: "7 ימים",
  month: "30 ימים",
  "3months": "90 ימים",
};

const STATUS_LABEL: Record<string, string> = {
  PENDING: "ממתין",
  CONFIRMED: "מאושר",
  REJECTED: "נדחה",
  CANCELLED: "בוטל",
  COMPLETED: "הסתיים",
};

const STATUS_COLOR: Record<string, string> = {
  PENDING: "#92600A",
  CONFIRMED: "#2F6B4F",
  REJECTED: "#B3261E",
  CANCELLED: "#B8AEA2",
  COMPLETED: "#3B546E",
};

const AXIS_TICK = { fontSize: 12, fill: "#6A6058" };
const GRID = "#E8E0D5";

interface StatsData {
  timeframe: string;
  totals: {
    customers: number;
    suppliers: number;
    verifiedSuppliers: number;
    activeSuppliers: number;
    reviews: number;
    profileViews: number;
    avgRating: number;
  };
  period: {
    newCustomers: number;
    customerDeltaPct: number;
    newSuppliers: number;
    newMeetings: number;
    meetingDeltaPct: number;
    newProfileViews: number;
  };
  meetingsByStatus: Array<{ status: string; count: number }>;
  suppliersByCategory: Array<{ category: string; count: number }>;
  customersByArea: Array<{ area: string; count: number }>;
  topByRating: Array<{ id: string; name: string; slug: string; ratingAvg: number; ratingCount: number; category: string }>;
  topByMeetings: Array<{ id: string; name: string; slug: string; category: string; count: number }>;
  series: {
    signups: Array<{ date: string; count: number }>;
    meetings: Array<{ date: string; count: number }>;
    views: Array<{ date: string; count: number }>;
  };
}

const fetcher = (url: string) =>
  fetch(url).then((r) => r.json()).then((j) => j.data as StatsData);

export default function AdminDashboard() {
  const [tf, setTf] = useState<Timeframe>("month");
  const { data, isLoading } = useSWR<StatsData>(
    `/api/admin/stats?tf=${tf}`,
    fetcher,
    { revalidateOnFocus: false, refreshInterval: 60_000 }
  );

  const cards: Array<{ label: string; value: number; delta?: number; sub?: string }> = [
    {
      label: "לקוחות",
      value: data?.totals.customers ?? 0,
      delta: data?.period.customerDeltaPct,
      sub: `+${data?.period.newCustomers ?? 0} בתקופה`,
    },
    {
      label: "ספקים",
      value: data?.totals.suppliers ?? 0,
      sub: `${data?.totals.verifiedSuppliers ?? 0} מאומתים · ${data?.totals.activeSuppliers ?? 0} פעילים`,
    },
    {
      label: "פגישות בתקופה",
      value: data?.period.newMeetings ?? 0,
      delta: data?.period.meetingDeltaPct,
      sub: `סה״כ פעילות`,
    },
    {
      label: "ביקורות",
      value: data?.totals.reviews ?? 0,
      sub: `מצטברות`,
    },
    {
      label: "צפיות בפרופילים",
      value: data?.totals.profileViews ?? 0,
      sub: `+${data?.period.newProfileViews ?? 0} בתקופה`,
    },
  ];

  const series: Array<{ title: string; id: string; rows: Array<{ date: string; count: number }>; color: string }> = [
    { title: "הרשמות לקוחות", id: "signupsG", rows: data?.series.signups ?? [], color: "#8F6844" },
    { title: "פגישות חדשות", id: "meetingsG", rows: data?.series.meetings ?? [], color: "#2F6B4F" },
    { title: "צפיות בפרופילים", id: "viewsG", rows: data?.series.views ?? [], color: "#221B16" },
  ];

  return (
    <AdminLayout>
      <AdminPageHeader
        title="סקירה כללית"
        context={isLoading ? "טוען נתונים…" : `מתעדכן בכל דקה · תקופה: ${TF_LABEL[tf]}`}
        action={
          <div className="flex gap-1.5" role="group" aria-label="תקופה">
            {(Object.keys(TF_LABEL) as Timeframe[]).map((key) => (
              <button key={key} onClick={() => setTf(key)} aria-pressed={tf === key} className={chip(tf === key)}>
                {TF_LABEL[key]}
              </button>
            ))}
          </div>
        }
      />

      <div className="space-y-4">
        {/* Totals: plain number + label */}
        <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-white lg:grid-cols-5">
          {cards.map(({ label, value, delta, sub }) => (
            <div key={label} className="-mb-px -me-px border-b border-e border-border/70 px-5 py-5">
              <dt className="text-xs text-text-muted">{label}</dt>
              <dd className="mt-1">
                {isLoading && !data ? (
                  <span className="skeleton-shimmer block h-9 w-16 rounded-lg" />
                ) : (
                  <span className="font-display tnum text-3xl font-bold text-text-main">
                    {value.toLocaleString("he-IL")}
                  </span>
                )}
                {(delta !== undefined && delta !== null) || sub ? (
                  <span className="tnum mt-1.5 flex flex-wrap items-center gap-x-1.5 text-xs">
                    {delta !== undefined && delta !== null && delta !== 0 && (
                      <span
                        className={cn(
                          "inline-flex items-center gap-0.5 font-semibold",
                          delta > 0 ? "text-success" : "text-danger"
                        )}
                      >
                        {delta > 0 ? <TrendingUp className="h-3 w-3" /> : <TrendingDown className="h-3 w-3" />}
                        <span dir="ltr">{delta > 0 ? "+" : ""}{delta}%</span>
                      </span>
                    )}
                    {sub && <span className="text-text-muted">{sub}</span>}
                  </span>
                ) : null}
              </dd>
            </div>
          ))}
        </dl>

        {/* Time series: signups, meetings, views */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          {series.map(({ title, id, rows, color }) => (
            <ChartCard key={id} title={title}>
              <ResponsiveContainer width="100%" height={180}>
                <AreaChart data={rows}>
                  <defs>
                    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor={color} stopOpacity={0.28} />
                      <stop offset="95%" stopColor={color} stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                  <XAxis dataKey="date" hide />
                  <YAxis hide />
                  <Tooltip content={<DateTooltip />} cursor={{ stroke: "#D6CABB" }} />
                  <Area type="monotone" dataKey="count" stroke={color} strokeWidth={2} fill={`url(#${id})`} />
                </AreaChart>
              </ResponsiveContainer>
            </ChartCard>
          ))}
        </div>

        {/* Distributions: ranked bars, every value readable without hovering */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <ChartCard title="פגישות לפי סטטוס">
            <Distribution
              rows={(data?.meetingsByStatus ?? []).map((m) => ({
                key: m.status,
                name: STATUS_LABEL[m.status] ?? m.status,
                value: m.count,
                color: STATUS_COLOR[m.status] ?? "#B8AEA2",
              }))}
            />
          </ChartCard>

          <ChartCard title="ספקים לפי קטגוריה">
            <Distribution
              rows={(data?.suppliersByCategory ?? []).map((s) => ({
                key: s.category,
                name: CATEGORY_LABELS[s.category] ?? s.category,
                value: s.count,
                color: "#8F6844",
              }))}
            />
          </ChartCard>
        </div>

        {/* Top suppliers */}
        <ChartCard title="ספקים מובילים: בקשות פגישה">
          {(data?.topByMeetings ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-text-muted">אין נתונים עדיין</p>
          ) : (
            <ResponsiveContainer width="100%" height={Math.max(180, (data?.topByMeetings ?? []).length * 36)}>
              <BarChart data={data?.topByMeetings ?? []} layout="vertical" margin={{ left: 0, right: 8 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={120} tick={AXIS_TICK} axisLine={false} tickLine={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#F8F0E5" }} />
                <Bar dataKey="count" fill="#8F6844" radius={[6, 6, 6, 6]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>

        {/* Customers by area */}
        <ChartCard title="לקוחות לפי אזור האירוע">
          {(data?.customersByArea ?? []).length === 0 ? (
            <p className="py-6 text-center text-sm text-text-muted">אין נתונים עדיין</p>
          ) : (
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data?.customersByArea ?? []}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                <XAxis dataKey="area" tick={AXIS_TICK} axisLine={{ stroke: GRID }} tickLine={false} />
                <YAxis tick={AXIS_TICK} axisLine={false} tickLine={false} allowDecimals={false} />
                <Tooltip contentStyle={TOOLTIP_STYLE} cursor={{ fill: "#F8F0E5" }} />
                <Bar dataKey="count" fill="#C4956A" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          )}
        </ChartCard>
      </div>
    </AdminLayout>
  );
}

const TOOLTIP_STYLE = {
  borderRadius: 12,
  border: "1px solid #E8E0D5",
  boxShadow: "0 2px 6px rgb(34 27 22 / 0.06), 0 16px 40px -8px rgb(34 27 22 / 0.18)",
  fontSize: 12,
  color: "#221B16",
};

function Distribution({
  rows,
}: {
  rows: Array<{ key: string; name: string; value: number; color: string }>;
}) {
  if (rows.length === 0) {
    return <p className="py-6 text-center text-sm text-text-muted">אין נתונים עדיין</p>;
  }
  const sorted = [...rows].sort((x, y) => y.value - x.value);
  const max = Math.max(...sorted.map((r) => r.value), 1);
  return (
    <ul className="tnum space-y-2.5">
      {sorted.map((r) => (
        <li key={r.key} className="grid grid-cols-[minmax(0,9rem)_1fr_2.5rem] items-center gap-3 text-sm">
          <span className="truncate text-text-main">{r.name}</span>
          <span className="h-2 overflow-hidden rounded-full bg-primary-wash" aria-hidden>
            <span
              className="block h-full rounded-full"
              style={{ width: `${Math.max((r.value / max) * 100, 2)}%`, backgroundColor: r.color }}
            />
          </span>
          <span className="text-end font-semibold text-text-main">{r.value}</span>
        </li>
      ))}
    </ul>
  );
}

function ChartCard({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-border bg-white p-5">
      <h2 className="mb-4 text-lg font-bold text-text-main">{title}</h2>
      {children}
    </section>
  );
}

function DateTooltip({ active, payload }: { active?: boolean; payload?: Array<{ payload: { date: string; count: number } }> }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  const d = new Date(p.date);
  return (
    <div className="tnum rounded-xl border border-border bg-white px-3 py-2 text-xs shadow-[var(--shadow-dropdown)]">
      <div className="font-semibold text-text-main">{d.toLocaleDateString("he-IL", { day: "numeric", month: "short" })}</div>
      <div className="text-text-muted">{p.count}</div>
    </div>
  );
}
