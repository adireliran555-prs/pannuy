"use client";

import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronRight, ChevronLeft, RefreshCw, Calendar, CheckCircle, ExternalLink } from "lucide-react";
import SupplierDashboardLayout from "@/components/common/SupplierDashboardLayout";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import ExternalCalendarCard from "@/components/supplier/ExternalCalendarCard";
import MeetingsFeedCard from "@/components/supplier/MeetingsFeedCard";
import { HEBREW_DAYS, HEBREW_MONTHS, getDaysInMonth, getFirstDayOfMonth } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { BRAND_CALENDAR_NAME, BRAND_NAME } from "@/lib/branding";

type DayStatus = "available" | "blocked" | "confirmed" | "pending";

interface BlockedDay {
  id: string;
  date: string;
}

type CalendarChoice = "GOOGLE" | "ICLOUD" | "OUTLOOK";

const CHOICE_LABEL: Record<CalendarChoice, string> = {
  GOOGLE: "Google",
  ICLOUD: "iPhone",
  OUTLOOK: "Outlook",
};

const GOOGLE_CALENDAR_URL = "https://calendar.google.com/calendar/u/0/r";

interface ExternalState {
  provider: "ICLOUD" | "OUTLOOK" | null;
  url: string | null;
  syncedAt: string | null;
}

/** How the dedicated Google calendar works. Shown in the connected box and,
 *  larger, in the pop-up right after the first connection. */
function GoogleCalendarHowTo() {
  return (
    <>
      יצרנו עבורכם יומן בשם <span className="font-bold">&quot;{BRAND_CALENDAR_NAME}&quot;</span> ב־Google Calendar.
      כדי לחסום תאריך, צרו אירוע ובחרו את היומן הזה. רק אירועים ביומן זה נמשכים לאתר,
      שאר היומנים הפרטיים שלכם נשארים פרטיים.
    </>
  );
}

/**
 * One place to connect a calendar: the supplier picks Google, iPhone or
 * Outlook and only that flow is shown. Connected calendars appear as green
 * boxes; another one can still be added from the same card.
 */
function CalendarConnections({ onSynced }: { onSynced?: () => void }) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const justConnected = searchParams.get("connected") === "true";

  const [loaded, setLoaded] = useState(false);
  const [googleConnected, setGoogleConnected] = useState(justConnected);
  const [external, setExternal] = useState<ExternalState>({ provider: null, url: null, syncedAt: null });
  const [choice, setChoice] = useState<CalendarChoice>("GOOGLE");
  const [addingMore, setAddingMore] = useState(false);
  // First-connection explainer, opened when Google sends the supplier back.
  const [howToOpen, setHowToOpen] = useState(justConnected);

  const [isConnecting, setIsConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/supplier/profile")
      .then((r) => r.json())
      .then((j) => {
        const sp = j.data ?? j.supplier ?? j;
        if (sp?.googleCalendarId) setGoogleConnected(true);
        setExternal({
          provider: sp?.externalCalendarProvider ?? null,
          url: sp?.externalCalendarUrl ?? null,
          syncedAt: sp?.externalCalendarSyncedAt ?? null,
        });
      })
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, []);

  const closeHowTo = () => {
    setHowToOpen(false);
    // Drop ?connected=true so a refresh doesn't reopen the pop-up.
    router.replace("/supplier/calendar", { scroll: false });
  };

  const handleGoogleConnect = async () => {
    setIsConnecting(true);
    setConnectError(null);
    try {
      const res = await fetch("/api/supplier/calendar/connect");
      const json = await res.json();
      if (json.success && json.data?.authUrl) {
        // OAuth must run in Safari/Chrome — in-app browsers (e.g. WhatsApp) often 400.
        window.location.assign(json.data.authUrl);
        return;
      }
      setConnectError(json.error ?? "לא ניתן להתחבר ל־Google. נסו שוב מ־Safari או Chrome.");
    } catch {
      setConnectError("שגיאת רשת. נסו שוב מ־Safari או Chrome.");
    } finally {
      setIsConnecting(false);
    }
  };

  const handleSync = useCallback(
    async (silent = false) => {
      setIsSyncing(true);
      if (!silent) setSyncMsg(null);
      try {
        const res = await fetch("/api/supplier/calendar/sync", { method: "POST" });
        const json = await res.json();
        if (res.ok && json.success) {
          setSyncMsg(`סונכרן (${json.data?.synced ?? 0} אירועים)`);
          onSynced?.();
        } else if (!silent) {
          setSyncMsg(json.error ?? "הסנכרון נכשל");
        }
      } catch {
        if (!silent) setSyncMsg("הסנכרון נכשל, נסו שוב");
      } finally {
        setIsSyncing(false);
      }
    },
    [onSynced]
  );

  // Auto-sync once when the page loads and we're connected, so the calendar is
  // always fresh without the supplier pressing "סנכרן עכשיו".
  const autoSyncedRef = useRef(false);
  useEffect(() => {
    if (googleConnected && !autoSyncedRef.current) {
      autoSyncedRef.current = true;
      handleSync(true);
    }
  }, [googleConnected, handleSync]);

  const externalConnected = Boolean(external.url);
  const anyConnected = googleConnected || externalConnected;
  // Types still open for connecting. iPhone and Outlook share one slot.
  const available: CalendarChoice[] = [
    ...(googleConnected ? [] : (["GOOGLE"] as CalendarChoice[])),
    ...(externalConnected ? [] : (["ICLOUD", "OUTLOOK"] as CalendarChoice[])),
  ];
  const activeChoice = available.includes(choice) ? choice : available[0];
  const showChooser = loaded && available.length > 0 && (!anyConnected || addingMore);

  if (!loaded && !googleConnected) {
    return (
      <div className="bg-white rounded-2xl border border-border p-5 flex items-center gap-4" aria-busy="true">
        <div className="h-10 w-10 rounded-xl skeleton-shimmer shrink-0" />
        <div className="flex-1 space-y-2">
          <div className="h-4 w-40 rounded-full skeleton-shimmer" />
          <div className="h-3 w-64 max-w-full rounded-full skeleton-shimmer" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {googleConnected && (
        <div className="bg-success-light border border-success/20 rounded-2xl px-5 py-4 space-y-3">
          <div className="flex items-center gap-3 flex-wrap">
            <CheckCircle className="h-5 w-5 text-success shrink-0" />
            <span className="font-semibold text-success text-sm">מחובר ל־Google Calendar</span>
          </div>
          <Button
            type="button"
            onClick={() => handleSync(false)}
            isLoading={isSyncing}
            fullWidth
            size="lg"
            className="bg-success shadow-none hover:bg-[#27593F] hover:shadow-none"
          >
            <RefreshCw className={cn("h-5 w-5", isSyncing && "animate-spin")} />
            {isSyncing ? "מסנכרנים יומן…" : "סנכרנו יומן עכשיו"}
          </Button>
          <p className="text-xs text-success leading-relaxed">
            <GoogleCalendarHowTo />
          </p>
          {syncMsg && <span className="block text-xs font-semibold text-success">{syncMsg}</span>}
        </div>
      )}

      {externalConnected && (
        <ExternalCalendarCard
          key={external.url}
          initialProvider={external.provider}
          initialUrl={external.url}
          initialSyncedAt={external.syncedAt}
          onSynced={onSynced}
          onConnectionChange={(connected) => {
            if (!connected) setExternal({ provider: null, url: null, syncedAt: null });
          }}
        />
      )}

      {showChooser && (
        <div className="bg-white rounded-2xl border border-border p-5 space-y-4 sm:p-6">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-wash">
              <Calendar className="h-5 w-5 text-primary-strong" />
            </div>
            <div className="min-w-0 flex-1">
              <h2 className="text-lg font-bold text-text-main">
                {anyConnected ? "חברו יומן נוסף" : "חברו את היומן שלכם"}
              </h2>
              <p className="text-text-muted text-sm mt-0.5 leading-relaxed">
                בחרו את היומן שבו אתם מנהלים את האירועים שלכם, ונחסום אוטומטית באתר את התאריכים התפוסים.
              </p>
            </div>
          </div>

          {available.length > 1 && (
            <div
              role="radiogroup"
              aria-label="סוג היומן"
              className={cn("grid gap-2", available.length === 3 ? "grid-cols-3" : "grid-cols-2")}
            >
              {available.map((c) => (
                <button
                  key={c}
                  type="button"
                  role="radio"
                  aria-checked={activeChoice === c}
                  onClick={() => setChoice(c)}
                  className={cn(
                    "h-11 rounded-full border px-2 text-sm font-semibold",
                    activeChoice === c
                      ? "border-primary-strong bg-primary-wash text-primary-dark"
                      : "border-border text-text-muted hover:bg-surface"
                  )}
                >
                  {CHOICE_LABEL[c]}
                </button>
              ))}
            </div>
          )}

          {activeChoice === "GOOGLE" ? (
            <div className="space-y-3">
              <p className="text-sm leading-relaxed text-text-main">
                ניצור עבורכם יומן ייעודי בשם &quot;{BRAND_CALENDAR_NAME}&quot; ב־Google Calendar. כל אירוע שתוסיפו
                אליו יחסום את התאריך ב־{BRAND_NAME}, ושאר היומנים שלכם נשארים פרטיים.
              </p>
              <p className="text-text-muted text-xs">פתחו את האתר ב־Safari או Chrome (לא מתוך WhatsApp).</p>
              {connectError && (
                <p role="alert" className="text-sm text-danger font-medium">{connectError}</p>
              )}
              <Button onClick={handleGoogleConnect} isLoading={isConnecting} fullWidth>
                חברו את Google Calendar
              </Button>
            </div>
          ) : (
            <ExternalCalendarCard
              key={activeChoice}
              embedded
              initialProvider={activeChoice}
              onSynced={onSynced}
              onConnectionChange={(connected, provider) => {
                if (!connected) return;
                setAddingMore(false);
                // Reload the saved link so the connected box has its details.
                fetch("/api/supplier/profile")
                  .then((r) => r.json())
                  .then((j) => {
                    const sp = j.data ?? j.supplier ?? j;
                    setExternal({
                      provider: sp?.externalCalendarProvider ?? provider,
                      url: sp?.externalCalendarUrl ?? "connected",
                      syncedAt: sp?.externalCalendarSyncedAt ?? new Date().toISOString(),
                    });
                  })
                  .catch(() => setExternal({ provider, url: "connected", syncedAt: new Date().toISOString() }));
              }}
            />
          )}
        </div>
      )}

      {loaded && anyConnected && available.length > 0 && !addingMore && (
        <button
          type="button"
          onClick={() => setAddingMore(true)}
          className="flex min-h-11 items-center text-sm font-semibold text-primary-strong underline underline-offset-2"
        >
          חברו יומן נוסף
        </button>
      )}

      {/* Google writes confirmed meetings into its own calendar; iPhone and
          Outlook get them through a subscription link instead. */}
      {loaded && (!googleConnected || externalConnected) && <MeetingsFeedCard />}

      {/* First connection: explain, in large text, how the new calendar works */}
      <Modal open={howToOpen} onClose={closeHowTo} title="היומן מחובר!">
        <div className="space-y-5 pb-2">
          <p className="text-lg leading-relaxed text-text-main">
            <GoogleCalendarHowTo />
          </p>
          <div className="flex flex-col gap-2">
            <a
              href={GOOGLE_CALENDAR_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="pressable inline-flex h-14 items-center justify-center gap-2 rounded-full bg-primary-strong px-6 text-base font-bold text-white hover:bg-primary-dark"
            >
              <ExternalLink className="h-5 w-5" />
              נסו עכשיו ב־Google Calendar
            </a>
            <Button type="button" variant="secondary" size="lg" fullWidth onClick={closeHowTo}>
              הבנתי
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

export default function SupplierCalendarPage() {
  const today = new Date();
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth());
  const [calendarData, setCalendarData] = useState<Record<number, DayStatus>>({});
  const [blockedDays, setBlockedDays] = useState<BlockedDay[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | null>(null);
  const [isTogglingBlock, setIsTogglingBlock] = useState(false);
  const loadData = useCallback(async (y: number, m: number) => {
    const [meetingsRes, blockedRes] = await Promise.all([
      fetch("/api/supplier/meetings"),
      fetch(`/api/supplier/availability/block?year=${y}&month=${m + 1}`),
    ]);

    const meetingsJson = await meetingsRes.json();
    const blockedJson = await blockedRes.json();

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const meetings: any[] = meetingsJson.data ?? [];
    const blocked: BlockedDay[] = blockedJson.data ?? [];

    setBlockedDays(blocked);

    const data: Record<number, DayStatus> = {};

    // Map blocked days
    for (const b of blocked) {
      const d = new Date(b.date);
      if (d.getFullYear() === y && d.getMonth() === m) {
        data[d.getDate()] = "blocked";
      }
    }

    // Map meetings (confirmed/pending override blocked)
    for (const meeting of meetings) {
      const d = new Date(meeting.requestedDate);
      if (d.getFullYear() === y && d.getMonth() === m) {
        if (meeting.status === "CONFIRMED") {
          data[d.getDate()] = "confirmed";
        } else if (meeting.status === "PENDING") {
          data[d.getDate()] = data[d.getDate()] === "confirmed" ? "confirmed" : "pending";
        }
      }
    }

    setCalendarData(data);
  }, []);

  useEffect(() => {
    loadData(year, month);
  }, [year, month, loadData]);

  const prevMonth = () => {
    const newMonth = month === 0 ? 11 : month - 1;
    const newYear = month === 0 ? year - 1 : year;
    setMonth(newMonth);
    setYear(newYear);
    setSelectedDay(null);
  };

  const nextMonth = () => {
    const newMonth = month === 11 ? 0 : month + 1;
    const newYear = month === 11 ? year + 1 : year;
    setMonth(newMonth);
    setYear(newYear);
    setSelectedDay(null);
  };

  const handleDayClick = (day: number) => {
    setSelectedDay((prev) => (prev === day ? null : day));
  };

  const toggleBlock = async (day: number) => {
    const current = calendarData[day];
    setIsTogglingBlock(true);

    try {
      if (current === "blocked") {
        const blockedDay = blockedDays.find((b) => {
          const d = new Date(b.date);
          return d.getFullYear() === year && d.getMonth() === month && d.getDate() === day;
        });
        if (blockedDay) {
          await fetch(`/api/supplier/availability/${blockedDay.id}`, { method: "DELETE" });
        }
        setCalendarData((prev) => {
          const next = { ...prev };
          delete next[day];
          return next;
        });
        setBlockedDays((prev) => prev.filter((b) => b.id !== blockedDay?.id));
      } else if (!current) {
        const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
        const res = await fetch("/api/supplier/availability/block", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ date: dateStr, startTime: "00:00", endTime: "23:59" }),
        });
        if (res.ok) {
          const json = await res.json();
          setCalendarData((prev) => ({ ...prev, [day]: "blocked" }));
          if (json.data?.id) {
            setBlockedDays((prev) => [...prev, { id: json.data.id, date: dateStr }]);
          }
        }
      }
    } finally {
      setIsTogglingBlock(false);
      setSelectedDay(null);
    }
  };

  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);

  const calendarDays: (number | null)[] = [];
  for (let i = 0; i < firstDay; i++) calendarDays.push(null);
  for (let d = 1; d <= daysInMonth; d++) calendarDays.push(d);

  const STATUS_STYLES: Record<DayStatus, string> = {
    available: "bg-white hover:bg-primary-light text-text-main",
    blocked: "bg-danger-light text-danger cursor-default",
    confirmed: "bg-primary-strong text-white shadow-[var(--shadow-card)]",
    pending: "bg-warning text-white",
  };

  const STATUS_LEGEND = [
    { color: "bg-white border border-border", label: "פנוי" },
    { color: "bg-danger-light border border-danger/30", label: "חסום" },
    { color: "bg-primary-strong", label: "פגישה מאושרת" },
    { color: "bg-warning", label: "פגישה ממתינה" },
  ];

  return (
    <SupplierDashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="rise">
          <h1 className="text-2xl sm:text-3xl font-bold text-text-main">לוח זמנים</h1>
          <p className="text-text-muted text-sm mt-1">
            נהלו את הזמינות שלכם
          </p>
        </div>

        {/* Calendar connection: one card, the supplier picks the calendar type */}
        <Suspense
          fallback={
            <div className="bg-white rounded-2xl border border-border p-5 flex items-center gap-4" aria-busy="true">
              <div className="h-10 w-10 rounded-xl skeleton-shimmer shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 w-40 rounded-full skeleton-shimmer" />
                <div className="h-3 w-64 max-w-full rounded-full skeleton-shimmer" />
              </div>
            </div>
          }
        >
          <CalendarConnections onSynced={() => loadData(year, month)} />
        </Suspense>

        {/* Calendar */}
        <div className="bg-white rounded-2xl border border-border overflow-hidden">
          {/* Month nav */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-border">
            <button
              onClick={prevMonth}
              aria-label="החודש הקודם"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-primary-wash"
            >
              <ChevronRight className="h-5 w-5 text-text-muted" />
            </button>
            <h2 className="tnum font-bold text-text-main text-xl" aria-live="polite">
              {HEBREW_MONTHS[month]} {year}
            </h2>
            <button
              onClick={nextMonth}
              aria-label="החודש הבא"
              className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-primary-wash"
            >
              <ChevronLeft className="h-5 w-5 text-text-muted" />
            </button>
          </div>

          {/* Day headers */}
          <div className="grid grid-cols-7 px-2 pt-3 pb-1">
            {HEBREW_DAYS.map((d) => (
              <div
                key={d}
                className="text-center text-xs font-bold text-text-muted py-1"
              >
                {d}
              </div>
            ))}
          </div>

          {/* Days */}
          <div className="grid grid-cols-7 gap-1 p-2">
            {calendarDays.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} />;

              const status = calendarData[day] as DayStatus | undefined;
              const isToday =
                year === today.getFullYear() &&
                month === today.getMonth() &&
                day === today.getDate();
              const isSelected = selectedDay === day;
              const isClickable = !status || status === "blocked" || status === "available";

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => isClickable && handleDayClick(day)}
                  className={cn(
                    "tnum relative flex aspect-square items-center justify-center rounded-xl text-sm font-semibold transition-colors duration-150 sm:aspect-auto sm:h-14",
                    status ? STATUS_STYLES[status] : STATUS_STYLES.available,
                    // Today: emphasized number + a dot marker (no ring), so it's
                    // distinct from the selected day's ring.
                    isToday && !status && "text-primary-strong font-bold",
                    // Selected: a clear ring + offset (the only ringed day).
                    isSelected && "ring-2 ring-primary-strong ring-offset-2",
                    !isClickable && "cursor-default"
                  )}
                >
                  {day}
                  {isToday && (
                    <span className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1 h-1 rounded-full bg-primary-strong" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Selected day actions */}
          {selectedDay !== null && (
            <div className="border-t border-border px-6 py-4 flex items-center gap-3">
              <span className="text-sm font-semibold text-text-main">
                {selectedDay} {HEBREW_MONTHS[month]}
              </span>
              {calendarData[selectedDay] === "blocked" ? (
                <Button
                  size="sm"
                  variant="secondary"
                  isLoading={isTogglingBlock}
                  onClick={() => toggleBlock(selectedDay)}
                >
                  בטלו חסימה
                </Button>
              ) : (
                <Button
                  size="sm"
                  variant="danger"
                  isLoading={isTogglingBlock}
                  onClick={() => toggleBlock(selectedDay)}
                >
                  חסמו יום
                </Button>
              )}
              <button
                onClick={() => setSelectedDay(null)}
                className="ms-auto flex h-11 items-center px-2 text-sm font-semibold text-text-muted hover:text-text-main"
              >
                ביטול
              </button>
            </div>
          )}

          {/* Legend */}
          <div className="border-t border-border px-6 py-4 flex flex-wrap gap-4">
            {STATUS_LEGEND.map(({ color, label }) => (
              <div key={label} className="flex items-center gap-2 text-xs text-text-muted">
                <div className={`h-3.5 w-3.5 rounded-full ${color}`} />
                {label}
              </div>
            ))}
          </div>
        </div>
      </div>
    </SupplierDashboardLayout>
  );
}
