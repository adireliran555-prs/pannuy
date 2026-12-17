"use client";

import { useState, useEffect } from "react";
import useSWR from "swr";
import Link from "next/link";
import { Video, Phone, Users, Calendar, Clock, CheckCircle, X, CalendarPlus } from "lucide-react";
import SupplierDashboardLayout from "@/components/common/SupplierDashboardLayout";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import Modal from "@/components/ui/Modal";
import Input from "@/components/ui/Input";
import { DEFAULT_COMMISSION_RATE, formatRate } from "@/lib/commission";
import { Skeleton } from "@/components/ui/Skeleton";
import { formatHebrewDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

type Tab = "pending" | "confirmed" | "past";

const MEETING_TYPE_ICONS: Record<string, React.ElementType> = {
  VIDEO: Video,
  PHONE: Phone,
  IN_PERSON: Users,
};

const MEETING_TYPE_LABELS: Record<string, string> = {
  VIDEO: "שיחת וידאו",
  PHONE: "שיחת טלפון",
  IN_PERSON: "פגישה פנים אל פנים",
};

function useCountdowns(meetings: { id: string; createdAt: string; status: string }[]) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const pending = meetings.filter((m) => m.status === "PENDING");
    if (pending.length === 0) return;
    const interval = setInterval(() => setNow(Date.now()), 60_000);
    return () => clearInterval(interval);
  }, [meetings]);

  return now;
}

function getCountdownLabel(createdAt: string, now: number): { label: string; color: "amber" | "red" } {
  const expiresAt = new Date(createdAt).getTime() + 24 * 60 * 60 * 1000;
  const msLeft = expiresAt - now;

  if (msLeft <= 0) {
    return { label: "פג", color: "red" };
  }

  const totalMinutes = Math.floor(msLeft / 60_000);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  const label = `פג בעוד ${hours} שע׳ ${minutes} דק׳`;
  const color = hours < 2 ? "red" : "amber";
  return { label, color };
}

async function fetcher(url: string) {
  const res = await fetch(url);
  if (!res.ok) throw new Error("Failed");
  const json = await res.json();
  return json.data ?? [];
}

export default function SupplierBookingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("pending");
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [actionError, setActionError] = useState<{ id: string; message: string } | null>(null);
  const [confirmAction, setConfirmAction] = useState<{ id: string; action: "reject" | "complete" } | null>(null);
  const [dealAmount, setDealAmount] = useState("");

  const { data: meetings = [], mutate, isLoading } = useSWR(
    "/api/supplier/meetings",
    fetcher,
    { revalidateOnFocus: false }
  );

  const now = useCountdowns(meetings);

  const pendingMeetings = meetings.filter((m: { status: string }) => m.status === "PENDING");
  const confirmedMeetings = meetings.filter((m: { status: string }) => m.status === "CONFIRMED");
  const pastMeetings = meetings.filter((m: { status: string }) =>
    ["COMPLETED", "REJECTED", "CANCELLED"].includes(m.status)
  );

  const getTabMeetings = () => {
    if (activeTab === "pending") return pendingMeetings;
    if (activeTab === "confirmed") return confirmedMeetings;
    return pastMeetings;
  };

  const handleAction = async (id: string, action: "confirm" | "reject" | "complete") => {
    let dealAmountIls: number | undefined;
    if (action === "complete") {
      const n = Number(dealAmount.replace(/[^\d]/g, ""));
      if (!Number.isFinite(n) || n <= 0) {
        setActionError({ id, message: "יש להזין את סכום העסקה (לפני מע\"מ)" });
        return;
      }
      dealAmountIls = n;
    }
    setActionLoading(id + action);
    setActionError(null);
    try {
      const res = await fetch(`/api/supplier/meetings/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, ...(dealAmountIls !== undefined ? { dealAmountIls } : {}) }),
      });
      if (res.ok) {
        setConfirmAction(null);
        setDealAmount("");
        mutate();
        return;
      }
      const j = await res.json().catch(() => ({}));
      setActionError({
        id,
        message: typeof j.error === "string" ? j.error : "הפעולה נכשלה. נסו שוב.",
      });
    } catch {
      setActionError({ id, message: "שגיאת תקשורת. בדקו את החיבור ונסו שוב." });
    } finally {
      setActionLoading(null);
    }
  };

  const confirmTitle = confirmAction?.action === "reject" ? "דחיית בקשת פגישה" : "סיום האירוע";
  const dealNumber = Number(dealAmount.replace(/[^\d]/g, ""));
  const commissionPreview = dealNumber > 0 ? Math.round(dealNumber * DEFAULT_COMMISSION_RATE) : null;
  const confirmBody =
    confirmAction?.action === "reject"
      ? "הלקוח יקבל הודעה שהבקשה נדחתה. לא ניתן לבטל פעולה זו. להמשיך?"
      : "הזינו את סכום העסקה שנסגרה. עמלת הפלטפורמה תחושב ממנו, והסימון משחרר עמלות הפניה. לא ניתן לבטל פעולה זו.";

  const tabs: { id: Tab; label: string; count: number }[] = [
    { id: "pending", label: "ממתינות", count: pendingMeetings.length },
    { id: "confirmed", label: "מאושרות", count: confirmedMeetings.length },
    { id: "past", label: "הסתיימו", count: pastMeetings.length },
  ];

  const tabMeetings = getTabMeetings();

  return (
    <SupplierDashboardLayout>
      <div className="space-y-6">
        <div className="rise">
          <h1 className="text-2xl sm:text-3xl font-bold text-text-main">ניהול פגישות</h1>
          <p className="text-text-muted text-sm mt-1">אשרו, דחו ונהלו את כל הפגישות שלכם</p>
        </div>

        <div role="tablist" aria-label="סינון פגישות" className="flex gap-1 rounded-full bg-primary-wash p-1">
          {tabs.map(({ id, label, count }) => (
            <button
              key={id}
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={cn(
                "flex h-11 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold",
                activeTab === id
                  ? "bg-white text-text-main shadow-[var(--shadow-card)]"
                  : "text-text-muted hover:text-text-main"
              )}
            >
              {label}
              {count > 0 && (
                <span
                  className={cn(
                    "tnum flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold",
                    activeTab === id && id === "pending"
                      ? "bg-warning text-white"
                      : activeTab === id
                      ? "bg-primary-strong text-white"
                      : "bg-border text-text-muted"
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="bg-white rounded-2xl border border-border p-5">
                <Skeleton className="h-16 w-full" />
              </div>
            ))}
          </div>
        ) : tabMeetings.length === 0 ? (
          <EmptyState
            emoji={activeTab === "pending" ? "⏳" : activeTab === "confirmed" ? "📅" : "✅"}
            title={
              activeTab === "pending"
                ? "אין בקשות ממתינות"
                : activeTab === "confirmed"
                ? "אין פגישות מאושרות"
                : "אין פגישות בעבר"
            }
          />
        ) : (
          <div className="space-y-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {tabMeetings.map((meeting: any) => {
              const TypeIcon = MEETING_TYPE_ICONS[meeting.meetingType] || Video;
              const customerInitial = meeting.customer?.name?.charAt(0) ?? "כ";

              return (
                <div
                  key={meeting.id}
                  className="bg-white rounded-2xl border border-border p-5 space-y-4"
                >
                  <div className="flex items-start gap-4">
                    <div className="font-display flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-wash text-xl font-bold text-primary-strong">
                      {customerInitial}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <p className="font-bold text-text-main">
                          {meeting.customer?.name ?? "לקוח"}
                        </p>
                        {meeting.status === "PENDING" && (() => {
                          const countdown = getCountdownLabel(meeting.createdAt, now);
                          return (
                            <div className="flex items-center gap-1.5">
                              <Badge variant="warning" size="sm">
                                <Clock className="h-3 w-3" />
                                ממתין
                              </Badge>
                              <span
                                className={cn(
                                  "tnum text-xs font-bold px-2 py-0.5 rounded-full",
                                  countdown.color === "red"
                                    ? "bg-danger-light text-danger"
                                    : "bg-warning-light text-warning"
                                )}
                              >
                                {countdown.label}
                              </span>
                            </div>
                          );
                        })()}
                        {meeting.status === "CONFIRMED" && (
                          <Badge variant="success" size="sm">
                            <CheckCircle className="h-3 w-3" />
                            מאושר
                          </Badge>
                        )}
                        {["COMPLETED", "REJECTED", "CANCELLED"].includes(meeting.status) && (
                          <Badge variant="default" size="sm">
                            {meeting.status === "COMPLETED" ? "הושלם" : "בוטל/נדחה"}
                          </Badge>
                        )}
                      </div>

                      {meeting.status !== "PENDING" && meeting.customer?.phone && (
                        <p className="text-sm text-text-muted mt-0.5 flex items-center gap-1">
                          <Phone className="h-3.5 w-3.5 shrink-0" />
                          <span className="ltr">{meeting.customer.phone}</span>
                        </p>
                      )}

                      <div className="tnum flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-sm text-text-muted">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatHebrewDate(meeting.requestedDate)}
                        </span>
                        <span className="flex items-center gap-1 ltr">
                          <Clock className="h-3.5 w-3.5 rtl" />
                          {meeting.startTime}
                        </span>
                        <span className="flex items-center gap-1">
                          <TypeIcon className="h-3.5 w-3.5" />
                          {MEETING_TYPE_LABELS[meeting.meetingType] ?? meeting.meetingType}
                        </span>
                      </div>

                      {meeting.customerNotes && (
                        <p className="mt-2 text-sm text-text-muted bg-surface rounded-lg px-3 py-2 border border-border/50 line-clamp-2">
                          {meeting.customerNotes}
                        </p>
                      )}
                    </div>
                  </div>

                  {actionError && actionError.id === meeting.id && !confirmAction && (
                    <p role="alert" className="rounded-xl bg-danger-light border border-danger/30 px-3 py-2 text-sm text-danger">
                      {actionError.message}
                    </p>
                  )}

                  {meeting.status === "PENDING" && (
                    <div className="flex gap-3 pt-2 border-t border-border">
                      <Button
                        size="sm"
                        onClick={() => handleAction(meeting.id, "confirm")}
                        isLoading={actionLoading === meeting.id + "confirm"}
                        className="flex-1"
                      >
                        <CheckCircle className="h-4 w-4" />
                        אשרו פגישה
                      </Button>
                      <Button
                        variant="danger"
                        size="sm"
                        onClick={() => { setActionError(null); setConfirmAction({ id: meeting.id, action: "reject" }); }}
                        isLoading={actionLoading === meeting.id + "reject"}
                        className="shrink-0"
                      >
                        <X className="h-4 w-4" />
                        דחו
                      </Button>
                    </div>
                  )}

                  {meeting.status === "CONFIRMED" && (
                    <div className="pt-2 border-t border-border space-y-2">
                      {meeting.meetingType === "VIDEO" && (
                        <Link href={`/meet/${meeting.id}`} className="block">
                          <Button size="sm" fullWidth>
                            <Video className="h-4 w-4" />
                            הצטרפו לשיחת וידאו
                          </Button>
                        </Link>
                      )}
                      <a
                        href={`/api/supplier/meetings/${meeting.id}/ics`}
                        className="flex min-h-11 w-full items-center justify-center gap-2 rounded-full border border-border-strong bg-white px-4 text-sm font-semibold text-primary-strong hover:bg-primary-wash"
                      >
                        <CalendarPlus className="h-4 w-4" />
                        הוסיפו ליומן
                      </a>
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={() => { setActionError(null); setConfirmAction({ id: meeting.id, action: "complete" }); }}
                        isLoading={actionLoading === meeting.id + "complete"}
                        fullWidth
                      >
                        <CheckCircle className="h-4 w-4" />
                        האירוע התקיים, סיום
                      </Button>
                      <p className="text-xs text-text-muted mt-1.5 text-center">
                        בסיום תתבקשו להזין את סכום העסקה לחישוב העמלה, והסימון משחרר עמלות הפניה
                      </p>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal
        open={confirmAction !== null}
        onClose={() => { if (!actionLoading) setConfirmAction(null); }}
        title={confirmTitle}
        size="sm"
      >
        {confirmAction && (
          <div className="space-y-4">
            <p className="text-sm text-text-main leading-relaxed">{confirmBody}</p>
            {confirmAction.action === "complete" && (
              <div className="space-y-1.5">
                <Input
                  label="סכום העסקה (₪, לפני מע״מ)"
                  type="text"
                  inputMode="numeric"
                  ltr
                  placeholder="לדוגמה: 8500"
                  value={dealAmount}
                  onChange={(e) => setDealAmount(e.target.value)}
                />
                {commissionPreview !== null && (
                  <p className="text-xs text-text-muted">
                    עמלת הפלטפורמה ({formatRate(DEFAULT_COMMISSION_RATE)}): ₪{commissionPreview.toLocaleString("he-IL")}
                  </p>
                )}
              </div>
            )}
            {actionError?.id === confirmAction.id && (
              <p role="alert" className="rounded-xl bg-danger-light border border-danger/30 px-3 py-2 text-sm text-danger">
                {actionError.message}
              </p>
            )}
            <div className="flex gap-3">
              <Button variant="secondary" fullWidth onClick={() => setConfirmAction(null)} disabled={!!actionLoading}>
                ביטול
              </Button>
              <Button
                variant={confirmAction.action === "reject" ? "danger" : "primary"}
                fullWidth
                isLoading={actionLoading === confirmAction.id + confirmAction.action}
                onClick={() => handleAction(confirmAction.id, confirmAction.action)}
              >
                {confirmAction.action === "reject" ? "כן, דחו" : "כן, סיימו"}
              </Button>
            </div>
          </div>
        )}
      </Modal>
    </SupplierDashboardLayout>
  );
}
