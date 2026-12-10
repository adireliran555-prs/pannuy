"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { Copy, Check, LogOut, MessageCircle } from "lucide-react";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import TopEventsLogo from "@/components/common/TopEventsLogo";
import { formatHebrewDate } from "@/lib/utils";
import { CATEGORY_LABELS_SINGULAR } from "@/lib/categories";
import { BRAND_NAME } from "@/lib/branding";
import { AGENT_REFERRAL_RATE, formatRate } from "@/lib/commission";

const SITE_URL = "https://topeventer.co.il";

const STATUS_LABEL: Record<string, string> = {
  PENDING: "ממתין לאירוע",
  CONFIRMED: "אושר לתשלום",
  PAID: "שולם",
  CANCELLED: "בוטל",
};
const STATUS_VARIANT: Record<string, "warning" | "success" | "info" | "default"> = {
  PENDING: "warning",
  CONFIRMED: "success",
  PAID: "info",
  CANCELLED: "default",
};

interface Data {
  agent: { name: string; phone: string; email: string | null; referralCode: string };
  stats: {
    referredCustomers: number;
    referredSuppliers: number;
    earnings: { pending: number; confirmed: number; paid: number; count: number };
  };
  recent: {
    id: string;
    amountIls: number;
    status: string;
    eventDate: string;
    dealAmountIls: number | null;
    supplierName: string;
    supplierCategory: string;
  }[];
}

async function fetcher(url: string): Promise<Data> {
  const res = await fetch(url);
  const json = await res.json();
  if (!res.ok || !json.success) throw new Error(json.error ?? "שגיאה");
  return json.data;
}

export default function AgentDashboardPage() {
  const router = useRouter();
  const { data, error, isLoading } = useSWR("/api/agent/me", fetcher, { revalidateOnFocus: false });
  const [copied, setCopied] = useState(false);

  const shareUrl = data ? `${SITE_URL}/?ref=${data.agent.referralCode}` : "";
  const shareText = `היי! מחפשים ספקים לאירוע? ב־${BRAND_NAME} תמצאו ספקים מובחרים שפנויים בתאריך שלכם: ${shareUrl}`;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      /* clipboard unavailable */
    }
  };

  const logout = async () => {
    await fetch("/api/agent/auth/logout", { method: "POST" });
    router.push("/agent/login");
  };

  return (
    <div className="min-h-screen bg-surface">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-3">
            <TopEventsLogo href="/" size="sm" />
            <span className="rounded-full border border-primary/30 bg-primary-wash px-2.5 py-1 text-xs font-semibold text-primary-dark">
              סוכנים
            </span>
          </div>
          <button
            onClick={logout}
            className="-me-2 flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-text-muted hover:bg-primary-wash hover:text-text-main"
          >
            <LogOut size={16} /> יציאה
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
        {isLoading && (
          <div className="space-y-4" aria-busy="true">
            <div className="skeleton-shimmer h-9 w-48 rounded-xl" />
            <div className="skeleton-shimmer h-40 rounded-2xl" />
            <div className="skeleton-shimmer h-24 rounded-2xl" />
          </div>
        )}
        {error && (
          <p role="alert" className="rounded-2xl border border-danger/25 bg-danger-light px-4 py-3 text-sm font-medium text-danger">
            {error.message}
          </p>
        )}
        {data && (
          <>
            <div className="rise">
              <h1 className="text-2xl font-bold text-text-main sm:text-3xl">שלום, {data.agent.name.split(" ")[0]}</h1>
              <p className="mt-2 max-w-2xl text-sm leading-relaxed text-text-muted">
                אתם מרוויחים <strong className="tnum font-semibold text-text-main">{formatRate(AGENT_REFERRAL_RATE)}</strong> משווי כל עסקה שנסגרה והתקיימה
                דרך לקוח או ספק שהפניתם. העמלה מאושרת לתשלום אחרי שהאירוע התקיים.
              </p>
            </div>

            <section
              className="rise space-y-4 rounded-2xl border border-border bg-white p-5 sm:p-6"
              style={{ "--i": 1 } as React.CSSProperties}
            >
              <h2 className="text-lg font-bold text-text-main">קישור ההפניה שלכם</h2>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div dir="ltr" className="flex-1 break-all rounded-xl border border-border bg-surface px-4 py-3 text-left text-sm text-text-main">
                  {shareUrl}
                </div>
                <Button variant="secondary" onClick={copy} className="shrink-0" aria-live="polite">
                  {copied ? <Check size={16} /> : <Copy size={16} />}
                  {copied ? "הועתק" : "העתקה"}
                </Button>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-sm text-text-muted">
                  קוד: <span dir="ltr" className="tnum font-bold text-text-main">{data.agent.referralCode}</span>
                </p>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(shareText)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="pressable inline-flex min-h-11 items-center gap-2 rounded-full bg-success px-4 text-sm font-semibold text-white hover:bg-[#25573F]"
                >
                  <MessageCircle size={16} /> שיתוף בוואטסאפ
                </a>
              </div>
              <p className="text-sm text-text-muted">
                כל מי שנרשם דרך הקישור (לקוח או ספק) משויך אליכם ל־30 יום מרגע הלחיצה.
              </p>
            </section>

            <dl
              className="rise grid grid-cols-2 overflow-hidden rounded-2xl border border-border bg-white sm:grid-cols-4"
              style={{ "--i": 2 } as React.CSSProperties}
            >
              {[
                { label: "לקוחות שהופנו", value: data.stats.referredCustomers },
                { label: "ספקים שהופנו", value: data.stats.referredSuppliers },
                { label: "ממתין לאירוע", value: `₪${data.stats.earnings.pending.toLocaleString("he-IL")}` },
                {
                  label: "זמין לתשלום",
                  value: `₪${data.stats.earnings.confirmed.toLocaleString("he-IL")}`,
                  sub: `שולם עד כה: ₪${data.stats.earnings.paid.toLocaleString("he-IL")}`,
                },
              ].map(({ label, value, sub }) => (
                <div key={label} className="-mb-px -me-px border-b border-e border-border/70 px-4 py-4 sm:px-5">
                  <dt className="text-xs text-text-muted">{label}</dt>
                  <dd className="font-display tnum mt-1 text-2xl font-bold text-text-main">{value}</dd>
                  {sub && <dd className="tnum mt-0.5 text-xs text-text-muted">{sub}</dd>}
                </div>
              ))}
            </dl>

            <section
              className="rise overflow-hidden rounded-2xl border border-border bg-white"
              style={{ "--i": 3 } as React.CSSProperties}
            >
              <div className="border-b border-border px-5 py-4">
                <h2 className="text-lg font-bold text-text-main">עמלות</h2>
              </div>
              {data.recent.length === 0 ? (
                <p className="px-5 py-10 text-center text-sm text-text-muted">
                  עדיין אין עמלות. שתפו את הקישור והעמלות יופיעו כאן אחרי שעסקאות ייסגרו.
                </p>
              ) : (
                <ul>
                  {data.recent.map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-3 border-b border-border/70 px-5 py-3.5 last:border-b-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-text-main">
                          {e.supplierName}
                          <span className="font-normal text-text-muted"> · {CATEGORY_LABELS_SINGULAR[e.supplierCategory] ?? e.supplierCategory}</span>
                        </p>
                        <p className="tnum text-xs text-text-muted">
                          אירוע ב־{formatHebrewDate(new Date(e.eventDate))}
                          {e.dealAmountIls ? ` · שווי עסקה ₪${e.dealAmountIls.toLocaleString("he-IL")}` : ""}
                        </p>
                      </div>
                      <div className="flex shrink-0 flex-col items-end gap-1">
                        <p className="tnum font-bold text-text-main">₪{e.amountIls.toLocaleString("he-IL")}</p>
                        <Badge size="sm" variant={STATUS_VARIANT[e.status] ?? "default"}>
                          {STATUS_LABEL[e.status] ?? e.status}
                        </Badge>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          </>
        )}
      </main>
    </div>
  );
}
