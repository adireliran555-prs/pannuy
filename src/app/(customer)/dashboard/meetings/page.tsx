"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Calendar, Video, Phone, Users, Clock, CheckCircle, XCircle, AlertCircle, ClipboardList, MapPin, Mail, Lock, ChevronLeft } from "lucide-react";
import DashboardLayout from "@/components/common/DashboardLayout";
import Button from "@/components/ui/Button";
import Badge from "@/components/ui/Badge";
import EmptyState from "@/components/ui/EmptyState";
import { Skeleton } from "@/components/ui/Skeleton";
import PendingOutcomePrompt from "@/components/customer/PendingOutcomePrompt";
import { useMeetings } from "@/hooks/useMeetings";
import { useEvent } from "@/hooks/useEvent";
import { formatHebrewDate } from "@/lib/utils";
import { cn } from "@/lib/utils";

type Tab = "upcoming" | "past" | "cancelled";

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

const STATUS_CONFIG = {
  PENDING: {
    label: "ממתין לאישור",
    variant: "warning" as const,
    icon: Clock,
  },
  CONFIRMED: {
    label: "מאושר",
    variant: "success" as const,
    icon: CheckCircle,
  },
  COMPLETED: {
    label: "הושלם",
    variant: "info" as const,
    icon: CheckCircle,
  },
  CANCELLED: {
    label: "בוטל",
    variant: "default" as const,
    icon: XCircle,
  },
  REJECTED: {
    label: "נדחה",
    variant: "default" as const,
    icon: XCircle,
  },
};

export default function MeetingsPage() {
  const [activeTab, setActiveTab] = useState<Tab>("upcoming");
  const [cancelError, setCancelError] = useState("");
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const { upcoming, past, cancelled, isLoading, mutate } = useMeetings();
  const { event } = useEvent();
  const hasActivePlan = event != null;

  const tabs: { id: Tab; label: string; count?: number }[] = [
    { id: "upcoming", label: "קרובות", count: upcoming.length },
    { id: "past", label: "הסתיימו", count: past.length },
    { id: "cancelled", label: "בוטלו", count: cancelled.length },
  ];

  const getMeetings = () => {
    if (activeTab === "upcoming") return upcoming;
    if (activeTab === "past") return past;
    return cancelled;
  };

  const meetings = getMeetings();

  const handleCancel = async (id: string) => {
    setCancelError("");
    setCancellingId(id);
    try {
      const res = await fetch(`/api/meetings/${id}/cancel`, { method: "PATCH" });
      if (!res.ok) {
        const json = await res.json().catch(() => null);
        setCancelError(json?.error ?? "ביטול הפגישה נכשל. נסו שנית.");
        return;
      }
      mutate();
    } catch {
      setCancelError("ביטול הפגישה נכשל. נסו שנית.");
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="rise">
          <h1 className="text-2xl font-bold text-text-main sm:text-3xl">
            הפגישות שלי
          </h1>
          <p className="mt-1 text-text-muted">
            נהלו את כל הפגישות עם הספקים
          </p>
        </div>

        {/* "What happened with X?" — referrals we haven't heard back on */}
        <PendingOutcomePrompt />

        {/* Back to the active event plan */}
        {hasActivePlan && (
          <Link
            href="/plan"
            className="pressable group flex min-h-12 items-center justify-between gap-3 rounded-2xl border border-border bg-white px-4 py-3 hover:border-border-strong"
          >
            <span className="flex items-center gap-2.5 font-semibold text-text-main">
              <ClipboardList className="h-5 w-5 flex-shrink-0 text-primary-strong" />
              חזרה לתוכנית האירוע
            </span>
            <ChevronLeft className="h-4 w-4 text-text-muted transition-[translate] duration-200 group-hover:-translate-x-1" />
          </Link>
        )}

        {/* Cancel error */}
        {cancelError && (
          <div role="alert" className="flex items-center gap-3 rounded-xl border border-danger/20 bg-danger-light px-4 py-3 text-sm font-semibold text-danger">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            {cancelError}
          </div>
        )}

        {/* Tabs — sticky. Solid opaque background so scrolled list content
            never bleeds through, with a subtle bottom border + shadow. */}
        <div className="sticky top-0 z-30 -mx-4 border-b border-border bg-surface px-4 pb-3 pt-2 sm:top-16 sm:-mx-6 sm:px-6">
        <div role="tablist" aria-label="סינון פגישות" className="flex gap-1 rounded-full bg-[#F1EBE2] p-1">
          {tabs.map(({ id, label, count }) => (
            <button
              key={id}
              role="tab"
              aria-selected={activeTab === id}
              onClick={() => setActiveTab(id)}
              className={cn(
                "flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full px-3 text-sm font-semibold",
                activeTab === id
                  ? "bg-white text-text-main shadow-[var(--shadow-card)]"
                  : "text-text-muted hover:text-text-main"
              )}
            >
              {label}
              {count !== undefined && count > 0 && (
                <span
                  className={cn(
                    "tnum flex h-5 min-w-5 items-center justify-center rounded-full px-1 text-xs font-bold",
                    activeTab === id
                      ? "bg-primary-strong text-white"
                      : "bg-border-strong/60 text-text-muted"
                  )}
                >
                  {count}
                </span>
              )}
            </button>
          ))}
        </div>
        </div>

        {/* Meetings list */}
        {isLoading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="rounded-2xl border border-border bg-white p-5">
                <div className="flex items-center gap-4">
                  <Skeleton className="h-16 w-16 flex-shrink-0 rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-4 w-32" />
                    <Skeleton className="h-3 w-48" />
                    <Skeleton className="h-3 w-24" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : meetings.length === 0 ? (
          <EmptyState
            emoji={activeTab === "upcoming" ? "📅" : activeTab === "past" ? "✅" : "❌"}
            title={
              activeTab === "upcoming"
                ? "אין פגישות קרובות"
                : activeTab === "past"
                ? "אין פגישות שהסתיימו"
                : "אין פגישות שבוטלו"
            }
            description={
              activeTab === "upcoming"
                ? "קבעו פגישה עם ספק שאהבתם"
                : undefined
            }
            ctaLabel={activeTab === "upcoming" ? "חפשו ספקים" : undefined}
            onCta={
              activeTab === "upcoming"
                ? () => (window.location.href = "/search")
                : undefined
            }
          />
        ) : (
          <div className="space-y-4">
            {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
            {meetings.map((meeting: any) => {
              const TypeIcon = MEETING_TYPE_ICONS[meeting.meetingType] || Video;
              const statusCfg =
                STATUS_CONFIG[meeting.status as keyof typeof STATUS_CONFIG] ||
                STATUS_CONFIG.PENDING;
              const StatusIcon = statusCfg.icon;
              const supplierPhoto = meeting.supplier?.photos?.[0]?.cloudinaryUrl;

              return (
                <div
                  key={meeting.id}
                  className="rounded-2xl border border-border bg-white p-4 shadow-[var(--shadow-card)] sm:p-5"
                >
                  <div className="flex items-start gap-4">
                    <Link
                      href={`/suppliers/${meeting.supplier.slug}`}
                      className="pressable flex-shrink-0 rounded-2xl"
                    >
                      <div className="relative h-16 w-16 overflow-hidden rounded-2xl bg-primary-light">
                        {supplierPhoto ? (
                          <Image
                            src={supplierPhoto}
                            alt={meeting.supplier.name}
                            fill
                            className="object-cover"

                          />
                        ) : (
                          <span className="font-display flex h-full w-full items-center justify-center text-2xl font-bold text-primary-strong">
                            {meeting.supplier.name?.charAt(0) ?? "?"}
                          </span>
                        )}
                      </div>
                    </Link>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2 flex-wrap">
                        <Link
                          href={`/suppliers/${meeting.supplier.slug}`}
                          className="font-display text-lg font-bold leading-tight text-text-main hover:text-primary-strong"
                        >
                          {meeting.supplier.name}
                        </Link>
                        <Badge variant={statusCfg.variant} size="sm">
                          <StatusIcon className="h-3 w-3" />
                          {statusCfg.label}
                        </Badge>
                      </div>

                      <div className="tnum mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-text-muted">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5" />
                          {formatHebrewDate(meeting.requestedDate)}
                        </span>
                        <span className="flex items-center gap-1 ltr">
                          <Clock className="h-3.5 w-3.5" />
                          {meeting.startTime}
                        </span>
                        <span className="flex items-center gap-1">
                          <TypeIcon className="h-3.5 w-3.5" />
                          {MEETING_TYPE_LABELS[meeting.meetingType] ?? meeting.meetingType}
                        </span>
                      </div>

                      {meeting.customerNotes && (
                        <p className="mt-3 rounded-xl bg-surface px-3 py-2 text-sm leading-relaxed text-text-muted">
                          {meeting.customerNotes}
                        </p>
                      )}

                      {meeting.status === "PENDING" && (
                        <p className="mt-3 flex items-center gap-1.5 rounded-xl border border-warning/20 bg-warning-light px-3 py-2 text-xs text-warning">
                          <Lock className="h-3.5 w-3.5 flex-shrink-0" />
                          פרטי הקשר ייחשפו לאחר שהספק יאשר את הפגישה
                        </p>
                      )}

                      {(meeting.status === "CONFIRMED" || meeting.status === "COMPLETED") && meeting.supplier?.phone && (
                        <div className="mt-3 space-y-1 rounded-xl border border-success/20 bg-success-light px-3 py-2.5">
                          <p className="text-xs font-bold text-success">פרטי הפגישה</p>
                          <a href={`tel:${meeting.supplier.phone}`} className="tnum flex min-h-9 items-center gap-2 text-sm font-medium text-text-main hover:text-success">
                            <Phone className="h-3.5 w-3.5 text-success" />
                            <span className="ltr">{meeting.supplier.phone}</span>
                          </a>
                          {meeting.supplier.email && (
                            <a href={`mailto:${meeting.supplier.email}`} className="flex min-h-9 items-center gap-2 text-sm font-medium text-text-main hover:text-success">
                              <Mail className="h-3.5 w-3.5 text-success" />
                              <span className="ltr">{meeting.supplier.email}</span>
                            </a>
                          )}
                          {meeting.meetingType === "IN_PERSON" && (
                            <p className="flex min-h-9 items-center gap-2 text-sm text-text-main">
                              <MapPin className="h-3.5 w-3.5 text-success" />
                              {meeting.supplier.meetingAddress ?? "הספק יעדכן את מקום המפגש"}
                            </p>
                          )}
                          {meeting.meetingType === "PHONE" && (
                            <p className="text-xs text-text-muted">הספק יתקשר אליכם בשעה שנקבעה</p>
                          )}
                          {meeting.meetingType === "VIDEO" && meeting.status === "CONFIRMED" && (
                            <Link href={`/meet/${meeting.id}`} className="block pt-2">
                              <Button size="sm" fullWidth>
                                <Video className="h-4 w-4" />
                                הצטרפו לשיחת וידאו
                              </Button>
                            </Link>
                          )}
                        </div>
                      )}

                      <div className="-ms-3 mt-3 flex flex-wrap gap-1">
                        {(meeting.status === "PENDING" || meeting.status === "CONFIRMED") && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleCancel(meeting.id)}
                            isLoading={cancellingId === meeting.id}
                            className="text-danger hover:bg-danger-light hover:text-danger"
                          >
                            בטלו פגישה
                          </Button>
                        )}
                        <Link href={`/suppliers/${meeting.supplier.slug}`}>
                          <Button variant="ghost" size="sm">
                            צפו בפרופיל
                          </Button>
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* CTA if no upcoming meetings. With an active plan the search box is
            demoted to a small secondary line — the plan is the main path.
            Without a plan, keep the big central discovery card. */}
        {activeTab === "upcoming" && !isLoading && meetings.length === 0 && (
          hasActivePlan ? (
            <p className="text-center text-sm text-text-muted">
              רוצים להוסיף ספק?{" "}
              <Link
                href="/search"
                className="font-semibold text-primary-strong hover:text-primary-dark"
              >
                גלו ספקים פנויים
              </Link>
            </p>
          ) : (
            <div className="rounded-2xl bg-ink p-6 text-center text-white sm:p-8">
              <p className="font-display text-2xl font-bold">
                מוכנים להתחיל לחפש?
              </p>
              <p className="mt-1.5 text-sm text-white/75">
                גלו ספקים פנויים בתאריך ובאזור שלכם
              </p>
              <Link
                href="/search"
                className="pressable mt-5 inline-flex h-12 items-center justify-center rounded-full bg-primary px-8 font-bold text-ink hover:bg-primary-light"
              >
                גלו ספקים
              </Link>
            </div>
          )
        )}
      </div>
    </DashboardLayout>
  );
}
