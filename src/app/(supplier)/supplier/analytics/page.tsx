"use client";

import { useState } from "react";
import useSWR from "swr";
import { TrendingUp, Eye, Calendar, CheckCircle, Percent, Clock, Heart, Bookmark } from "lucide-react";
import SupplierDashboardLayout from "@/components/common/SupplierDashboardLayout";
import { cn, formatRelativeHebrew } from "@/lib/utils";

type Timeframe = "week" | "month" | "3months";

const TIMEFRAME_LABELS: Record<Timeframe, string> = {
  week: "השבוע",
  month: "החודש",
  "3months": "3 חודשים",
};

const WEEK_DAYS = ["ראשון", "שני", "שלישי", "רביעי", "חמישי", "שישי", "שבת"];

interface AnalyticsData {
  views: number;
  requests: number;
  confirmed: number;
  rate: number;
  viewDeltaPct: number;
  requestDelta: number;
  weekData: number[];
  activity: Array<{ kind: "view" | "save" | "meeting"; text: string; at: string }>;
}

const fetcher = (url: string) =>
  fetch(url).then((r) => r.json()).then((j) => j.data as AnalyticsData);

export default function SupplierAnalyticsPage() {
  const [timeframe, setTimeframe] = useState<Timeframe>("month");
  const { data, isLoading } = useSWR<AnalyticsData>(
    `/api/supplier/analytics?tf=${timeframe}`,
    fetcher,
    { revalidateOnFocus: false }
  );

  const stats = data ?? {
    views: 0, requests: 0, confirmed: 0, rate: 0,
    viewDeltaPct: 0, requestDelta: 0, weekData: [0, 0, 0, 0, 0, 0, 0],
    activity: [],
  };
  const maxBar = Math.max(1, ...stats.weekData);

  const statCards = [
    {
      label: "צפיות בפרופיל",
      value: stats.views,
      delta: stats.viewDeltaPct !== 0 ? `${stats.viewDeltaPct > 0 ? "+" : ""}${stats.viewDeltaPct}%` : null,
      icon: Eye,
      color: "text-primary-strong",
      bg: "bg-primary-wash",
    },
    {
      label: "בקשות לפגישה",
      value: stats.requests,
      delta: stats.requestDelta !== 0 ? `${stats.requestDelta > 0 ? "+" : ""}${stats.requestDelta}` : null,
      icon: Calendar,
      color: "text-warning",
      bg: "bg-warning-light",
    },
    {
      label: "פגישות שאושרו",
      value: stats.confirmed,
      delta: null,
      icon: CheckCircle,
      color: "text-success",
      bg: "bg-success-light",
    },
    {
      label: "שיעור אישור",
      value: `${stats.rate}%`,
      delta: null,
      icon: Percent,
      color: "text-primary-strong",
      bg: "bg-primary-wash",
    },
  ];

  const ICONS = { view: Eye, save: Bookmark, meeting: Heart };

  return (
    <SupplierDashboardLayout>
      <div className="space-y-8">
        <div className="rise">
          <h1 className="text-2xl sm:text-3xl font-bold text-text-main">אנליטיקה</h1>
          <p className="text-text-muted text-sm mt-1">
            ראו כמה לקוחות צפו בפרופיל ואיפה מגיעות הפניות
          </p>
        </div>

        <div role="tablist" aria-label="טווח זמן" className="flex w-fit gap-1 rounded-full bg-primary-wash p-1">
          {(Object.keys(TIMEFRAME_LABELS) as Timeframe[]).map((key) => (
            <button
              key={key}
              role="tab"
              aria-selected={timeframe === key}
              onClick={() => setTimeframe(key)}
              className={cn(
                "flex h-11 items-center rounded-full px-5 text-sm font-semibold",
                timeframe === key
                  ? "bg-white text-text-main shadow-[var(--shadow-card)]"
                  : "text-text-muted hover:text-text-main"
              )}
            >
              {TIMEFRAME_LABELS[key]}
            </button>
          ))}
        </div>

        <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-white sm:grid-cols-4">
          {statCards.map(({ label, value, delta, icon: Icon, color }, i) => (
            <div
              key={label}
              className={cn(
                "space-y-2 p-4 sm:p-5",
                i % 2 === 1 && "border-s border-border",
                i >= 2 && "border-t border-border sm:border-t-0",
                i === 2 && "sm:border-s"
              )}
            >
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-text-muted">
                <Icon className={cn("h-4 w-4", color)} />
                {label}
              </dt>
              <dd className="font-display tnum text-3xl font-bold leading-none text-text-main">
                {isLoading ? "—" : value}
              </dd>
              {delta && (
                <div className={cn("tnum flex items-center gap-1 text-xs font-bold", delta.startsWith("-") ? "text-danger" : "text-success")}>
                  <TrendingUp className="h-3 w-3" />
                  {delta} לעומת התקופה הקודמת
                </div>
              )}
            </div>
          ))}
        </dl>

        <div className="bg-white rounded-2xl border border-border p-6">
          <h2 className="mb-6 text-xl font-bold text-text-main">צפיות לפי יום בשבוע</h2>
          <div className="flex items-end gap-2 sm:gap-4 h-40">
            {stats.weekData.map((val, idx) => {
              const heightPct = Math.round((val / maxBar) * 100);
              return (
                <div key={idx} className="flex flex-col items-center gap-2 flex-1">
                  <span className="tnum text-xs font-bold text-text-muted">{val}</span>
                  <div className="w-full relative" style={{ height: "100px" }}>
                    <div
                      className={cn(
                        "absolute bottom-0 inset-x-0 rounded-t-md transition-[height] duration-500",
                        heightPct > 70
                          ? "bg-primary-strong"
                          : heightPct > 40
                          ? "bg-primary-light"
                          : "bg-primary-wash"
                      )}
                      style={{ height: `${Math.max(heightPct, 3)}%`, minHeight: "4px" }}
                    />
                  </div>
                  <span className="text-[11px] font-semibold text-text-muted text-center whitespace-nowrap">
                    {WEEK_DAYS[idx]}
                  </span>
                </div>
              );
            })}
          </div>
          {stats.views === 0 && !isLoading && (
            <p className="text-xs text-text-muted text-center mt-4">
              עדיין אין צפיות בפרופיל. ככל שהפרופיל יופיע יותר, הנתונים כאן יתחילו להצטבר.
            </p>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-border overflow-hidden">
          <div className="px-6 py-4 border-b border-border">
            <h2 className="text-xl font-bold text-text-main">פעילות אחרונה</h2>
          </div>
          {stats.activity.length === 0 ? (
            <div className="px-6 py-10 text-center text-sm text-text-muted">
              {isLoading ? "טוען…" : "אין פעילות עדיין"}
            </div>
          ) : (
            <ul className="divide-y divide-border">
              {stats.activity.map((a, idx) => {
                const Icon = ICONS[a.kind];
                return (
                  <li key={idx} className="flex items-center gap-4 px-6 py-4">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary-wash text-primary-strong">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="flex-1 text-sm text-text-main">{a.text}</div>
                    <div className="tnum flex items-center gap-1 text-xs text-text-muted whitespace-nowrap">
                      <Clock className="h-3 w-3" />
                      {formatRelativeHebrew(a.at)}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="rounded-2xl border border-border bg-primary-wash p-5">
          <div className="flex items-start gap-4">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-primary-strong">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div>
              <h3 className="mb-1 font-bold text-text-main">טיפ לשיפור ביצועים</h3>
              <p className="text-text-muted text-sm leading-relaxed">
                פרופילים עם 10+ תמונות מקבלים בממוצע פי 2.5 יותר פניות. הוסיפו תמונות נוספות מתיק העבודות שלכם כדי לשפר את התוצאות.
              </p>
            </div>
          </div>
        </div>
      </div>
    </SupplierDashboardLayout>
  );
}
