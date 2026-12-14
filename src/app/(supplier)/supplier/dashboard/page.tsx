"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import useSWR from "swr";
import { Calendar, Check, Clock, Eye, CheckCircle, ArrowLeft, TrendingUp, ShieldCheck, Target } from "lucide-react";
import SupplierDashboardLayout from "@/components/common/SupplierDashboardLayout";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import { formatHebrewDate } from "@/lib/utils";
import { BRAND_NAME } from "@/lib/branding";

const MEETING_TYPE_LABELS: Record<string, string> = {
  VIDEO: "וידאו",
  PHONE: "טלפון",
  IN_PERSON: "פנים אל פנים",
};

async function fetcher(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed");
  const json = await res.json();
  return json.data ?? json.supplier ?? json.user ?? null;
}

async function analyticsFetcher(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed");
  const json = await res.json();
  return (json.data ?? null) as { views?: number } | null;
}

function getMeetingsThisWeek(meetings: { requestedDate: string; status: string }[]) {
  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  startOfWeek.setHours(0, 0, 0, 0);
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 7);

  return meetings.filter((m) => {
    const d = new Date(m.requestedDate);
    return (
      d >= startOfWeek &&
      d < endOfWeek &&
      (m.status === "CONFIRMED" || m.status === "PENDING")
    );
  }).length;
}

export default function SupplierDashboardPage() {
  const [supplierName, setSupplierName] = useState("");
  const [affiliateUrl, setAffiliateUrl] = useState<string | null>(null);
  const [affiliateEarnings, setAffiliateEarnings] = useState<number>(0);
  const [copied, setCopied] = useState(false);

  const { data: meetings = [] } = useSWR("/api/supplier/meetings", fetcher, {
    revalidateOnFocus: false,
  });
  const { data: profile } = useSWR("/api/supplier/profile", fetcher, {
    revalidateOnFocus: false,
  });
  const { data: analytics } = useSWR("/api/supplier/analytics", analyticsFetcher, {
    revalidateOnFocus: false,
  });
  const { data: referrals = [] } = useSWR("/api/supplier/referrals", fetcher, {
    revalidateOnFocus: false,
  });

  useEffect(() => {
    fetch("/api/supplier/auth/me")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.supplier?.name) {
          setSupplierName(json.supplier.name.split(" ")[0]);
        }
      });

    fetch("/api/supplier/affiliate")
      .then((r) => r.json())
      .then((json) => {
        if (json.affiliateUrl) setAffiliateUrl(json.affiliateUrl);
        if (typeof json.totalEarned === "number") setAffiliateEarnings(json.totalEarned);
      })
      .catch(() => {});
  }, []);

  const pendingMeetings = meetings.filter((m: { status: string }) => m.status === "PENDING");
  const confirmedMeetings = meetings.filter((m: { status: string }) => m.status === "CONFIRMED");
  const meetingsThisWeek = getMeetingsThisWeek(meetings);

  // Profile completion
  const completionItems = [
    {
      // Phrased as tasks: an open item must not read as already done.
      label: "חיבור יומן (Google, iPhone או Outlook)",
      done: !!profile?.googleCalendarId || !!profile?.externalCalendarUrl,
      href: "/supplier/calendar",
    },
    {
      label: "העלאת 5 תמונות לפחות",
      done: (profile?.photos?.length ?? 0) >= 5,
      href: "/supplier/profile",
    },
    {
      label: "הגדרת חבילות",
      done: (profile?.packages?.length ?? 0) > 0,
      href: "/supplier/profile",
    },
    {
      label: "כתיבת תיאור",
      done: (profile?.bioHe?.length ?? 0) >= 20,
      href: "/supplier/profile",
    },
  ];
  const completedCount = completionItems.filter((i) => i.done).length;
  const completionPct = Math.round((completedCount / completionItems.length) * 100);

  const profileViews =
    typeof analytics?.views === "number" ? analytics.views.toLocaleString("he-IL") : "—";

  const stats = [
    {
      label: "פגישות השבוע",
      value: meetingsThisWeek.toString(),
      icon: Calendar,
      bg: "bg-primary-light",
      iconColor: "text-primary-strong",
      valueColor: "text-text-main",
    },
    {
      label: "בקשות ממתינות",
      value: pendingMeetings.length.toString(),
      icon: Clock,
      bg: "bg-warning-light",
      iconColor: "text-warning",
      valueColor: "text-warning",
    },
    {
      label: "צפיות בפרופיל",
      value: profileViews,
      icon: Eye,
      bg: "bg-primary-wash",
      iconColor: "text-primary-strong",
      valueColor: "text-text-main",
    },
    {
      label: "סטטוס ספק",
      value: profile ? (profile.isVerified ? "מאומת" : "ממתין לאימות") : "—",
      icon: ShieldCheck,
      bg: profile && !profile.isVerified ? "bg-warning-light" : "bg-success-light",
      iconColor: profile && !profile.isVerified ? "text-warning" : "text-success",
      valueColor: profile && !profile.isVerified ? "text-warning !text-xl" : "text-success !text-2xl",
    },
  ];

  return (
    <SupplierDashboardLayout>
      <div className="space-y-8">
        {/* Welcome */}
        <div className="rise">
          <h1 className="text-2xl sm:text-3xl font-bold text-text-main">
            שלום{supplierName ? `, ${supplierName}` : ""}
          </h1>
          <p className="text-text-muted mt-1">הנה מה שמחכה לכם היום</p>
        </div>

        {/* Off-platform deal reporting */}
        <Link
          href="/supplier/deals"
          className="pressable rise flex items-center justify-between gap-3 rounded-2xl border border-warning/25 bg-warning-light px-4 py-3.5 hover:border-warning/50"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          <span className="text-sm">
            <span className="font-bold text-text-main block">סגרתם עסקה עם לקוח מהאתר?</span>
            <span className="text-text-muted">דיווח על עסקה בתוך 7 ימים, כפי שמוגדר בהסכם</span>
          </span>
          <span className="shrink-0 rounded-full bg-primary-strong px-4 py-2 text-xs font-bold text-white">דיווח על עסקה</span>
        </Link>

        {/* Affiliate link widget */}
        <div
          className="rise bg-white rounded-2xl border border-border p-5 space-y-3"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          <div>
            <h2 className="text-lg font-bold text-text-main">הלינק השיווקי שלכם</h2>
            <p className="text-sm text-text-muted mt-0.5">
              שלחו ללקוחות תפוסים. כשהם סוגרים ספק אחר, תרוויחו עמלה
            </p>
          </div>
          <div className="flex gap-2">
            <input
              readOnly
              dir="ltr"
              value={affiliateUrl ?? "טוען…"}
              aria-label="הלינק השיווקי שלכם"
              className="h-11 min-w-0 flex-1 truncate rounded-xl border border-border bg-surface px-3 text-sm text-text-main focus:border-primary-strong focus:outline-none"
            />
            <button
              onClick={() => {
                if (!affiliateUrl) return;
                navigator.clipboard.writeText(affiliateUrl).then(() => {
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                });
              }}
              className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full bg-primary-strong px-5 text-sm font-bold text-white hover:bg-primary-dark"
            >
              {copied ? (
                <>
                  <Check className="h-4 w-4" />
                  הועתק
                </>
              ) : (
                "העתיקו"
              )}
            </button>
          </div>
          <p className="tnum text-xs text-text-muted">
            ₪{affiliateEarnings.toLocaleString("he-IL")} שהרווחתם עד כה
          </p>
        </div>

        {/* Leads referred to this supplier */}
        {referrals.length > 0 && (
          <section className="bg-white rounded-2xl border border-border p-5">
            <div className="flex items-center gap-2 mb-1">
              <Target className="h-5 w-5 text-primary-strong" />
              <h2 className="text-lg font-bold text-text-main">לידים שהפנינו אליכם</h2>
            </div>
            <p className="text-sm text-text-muted mb-4">
              לקוחות שהתעניינו בכם דרך {BRAND_NAME}. בקשות הפגישה שלהם מופיעות בלשונית ״בקשות״, והתקשורת מתבצעת דרך המערכת בלבד.
            </p>
            <div className="space-y-2">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {referrals.slice(0, 5).map((r: any) => (
                <div
                  key={r.id}
                  className="flex items-center justify-between gap-3 rounded-xl border border-border px-4 py-2.5"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="font-semibold text-text-main text-sm truncate">
                      {r.customerFirstName}
                    </span>
                    <span className="text-xs text-text-muted">
                      · {r.channel === "WHATSAPP" ? "וואטסאפ" : "באתר"}
                    </span>
                    {r.hasMeeting && (
                      <span className="text-xs text-success">· כולל בקשת פגישה</span>
                    )}
                  </div>
                  <span className="tnum text-xs text-text-muted whitespace-nowrap">
                    {new Date(r.createdAt).toLocaleDateString("he-IL", {
                      day: "2-digit",
                      month: "2-digit",
                    })}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Stats grid */}
        <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-white sm:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, iconColor, valueColor }, i) => (
            <div
              key={label}
              className={
                "p-4 sm:p-5 " +
                (i % 2 === 1 ? "border-s border-border " : "") +
                (i >= 2 ? "border-t border-border sm:border-t-0 " : "") +
                (i === 2 ? "sm:border-s" : "")
              }
            >
              <dt className="flex items-center gap-1.5 text-xs font-semibold text-text-muted">
                <Icon className={`h-4 w-4 ${iconColor}`} />
                {label}
              </dt>
              <dd className={`font-display tnum mt-2 text-3xl font-bold leading-none ${valueColor}`}>{value}</dd>
            </div>
          ))}
        </dl>

        {/* Pending requests */}
        {pendingMeetings.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-text-main">בקשות ממתינות</h2>
              <Link
                href="/supplier/bookings"
                className="text-sm font-semibold text-primary-strong hover:text-primary-dark flex items-center gap-1"
              >
                ראו הכל
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="space-y-3">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {pendingMeetings.slice(0, 3).map((meeting: any) => (
                <div
                  key={meeting.id}
                  className="bg-white rounded-2xl border border-border p-4 flex items-center gap-4"
                >
                  <div className="w-10 h-10 rounded-full bg-primary-wash flex items-center justify-center text-primary-strong font-bold shrink-0">
                    {meeting.customer?.name?.charAt(0) ?? "כ"}
                  </div>

                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-text-main text-sm">
                      {meeting.customer?.name ?? "לקוח"} · {formatHebrewDate(meeting.requestedDate)}
                    </p>
                    <div className="flex items-center gap-2 text-xs text-text-muted mt-0.5">
                      <span dir="ltr">{meeting.startTime}</span>
                      <span>·</span>
                      <span>{MEETING_TYPE_LABELS[meeting.meetingType] ?? meeting.meetingType}</span>
                    </div>
                  </div>

                  <Link
                    href="/supplier/bookings"
                    className="pressable shrink-0 inline-flex h-11 items-center gap-1 rounded-full bg-primary-wash px-4 text-sm font-bold text-primary-dark hover:bg-primary-strong hover:text-white"
                  >
                    לטיפול
                    <ArrowLeft className="h-3.5 w-3.5" />
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Upcoming confirmed meetings */}
        {confirmedMeetings.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-text-main">הפגישות הקרובות</h2>
              <Link
                href="/supplier/bookings"
                className="text-sm font-semibold text-primary-strong hover:text-primary-dark flex items-center gap-1"
              >
                ראו הכל
                <ArrowLeft className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="bg-white rounded-2xl border border-border overflow-hidden">
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {confirmedMeetings.slice(0, 5).map((meeting: any, idx: number) => (
                <div
                  key={meeting.id}
                  className={`flex items-center gap-4 px-5 py-4 ${
                    idx < confirmedMeetings.length - 1 ? "border-b border-border" : ""
                  }`}
                >
                  <div className="shrink-0 text-center min-w-[48px]">
                    <div className="text-xs font-bold text-text-muted">
                      {new Date(meeting.requestedDate).toLocaleDateString("he-IL", {
                        month: "short",
                      })}
                    </div>
                    <div className="font-display tnum text-2xl font-bold text-primary-strong leading-none">
                      {new Date(meeting.requestedDate).getDate()}
                    </div>
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-text-main text-sm">
                      {meeting.customer?.name ?? "לקוח"} ·{" "}
                      {MEETING_TYPE_LABELS[meeting.meetingType] ?? meeting.meetingType}
                    </p>
                    <p className="text-xs text-text-muted mt-0.5 ltr">{meeting.startTime}</p>
                  </div>
                  <Badge variant="success" size="sm">
                    מאושר
                  </Badge>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Profile completion */}
        <section>
          <h2 className="text-lg font-bold text-text-main mb-4">השלמת הפרופיל שלכם</h2>
          <div className="bg-white rounded-2xl border border-border p-6 space-y-4">
            <div>
              <div className="flex items-center justify-between mb-2">
                <span className="tnum text-sm font-semibold text-text-main">
                  {completionPct}% הושלם
                </span>
                <span className="tnum text-xs text-text-muted">
                  {completedCount}/{completionItems.length} משימות
                </span>
              </div>
              <div className="h-2.5 bg-primary-wash rounded-full overflow-hidden">
                <div
                  className="h-full origin-right rounded-full bg-primary-strong transition-[width] duration-500"
                  style={{ width: `${completionPct}%` }}
                />
              </div>
            </div>

            <ul className="space-y-3">
              {completionItems.map(({ label, done, href }) => (
                <li key={label} className="flex items-center gap-3 text-sm">
                  <div
                    className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
                      done ? "bg-success-light text-success" : "bg-primary-wash text-text-muted"
                    }`}
                  >
                    {done ? (
                      <CheckCircle className="h-3.5 w-3.5" />
                    ) : (
                      <div className="w-1.5 h-1.5 rounded-full bg-border-strong" />
                    )}
                  </div>
                  <span className={done ? "text-text-main line-through opacity-60" : "text-text-main"}>
                    {label}
                  </span>
                  {!done && (
                    <Link
                      href={href}
                      className="ms-auto inline-flex items-center gap-1 py-2 text-xs font-semibold text-primary-strong hover:text-primary-dark"
                    >
                      השלימו
                      <ArrowLeft className="h-3 w-3" />
                    </Link>
                  )}
                </li>
              ))}
            </ul>

            <Link href="/supplier/profile" className="block">
              <Button variant="secondary" fullWidth size="sm">
                עדכנו פרופיל
              </Button>
            </Link>
          </div>
        </section>

        {/* Analytics teaser */}
        <section>
          <div className="flex items-center gap-4 rounded-2xl border border-border bg-primary-wash p-5">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white text-primary-strong">
              <TrendingUp className="h-5 w-5" />
            </div>
            <div className="flex-1">
              <p className="font-bold text-text-main">אנליטיקה ונתוני ביצוע</p>
              <p className="text-sm text-text-muted mt-0.5">ראו את כל הנתונים שלכם</p>
            </div>
            <Link href="/supplier/analytics">
              <Button size="sm" variant="secondary">
                אנליטיקה
              </Button>
            </Link>
          </div>
        </section>
      </div>
    </SupplierDashboardLayout>
  );
}
