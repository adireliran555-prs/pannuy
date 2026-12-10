"use client";

import { use, useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import Image from "next/image";
import { Video, Phone, Users, ChevronRight, CheckCircle, AlertCircle, Loader2 } from "lucide-react";
import Button from "@/components/ui/Button";
import StepProgress from "@/components/ui/StepProgress";
import Spinner from "@/components/ui/Spinner";
import AvailabilityCalendar from "@/components/common/AvailabilityCalendar";
import { formatHebrewDate, formatPrice } from "@/lib/utils";
import { cn } from "@/lib/utils";
import { withReturnTo } from "@/lib/return-to";
import { CATEGORY_LABELS_SINGULAR as CATEGORY_LABELS } from "@/lib/categories";

// UI meeting-type id → Prisma MeetingType enum
const MEETING_TYPE_ENUM: Record<string, string> = {
  video: "VIDEO",
  phone: "PHONE",
  "in-person": "IN_PERSON",
};

const PLACEHOLDER_PHOTO =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='1' height='1'%3E%3C/svg%3E";

interface BookSupplier {
  id: string;
  name: string;
  category: string;
  city?: string | null;
  profilePhoto: string;
  priceFrom: number | null;
}

const supplierFetcher = async (url: string): Promise<BookSupplier | null> => {
  const res = await fetch(url);
  if (!res.ok) return null;
  const json = await res.json();
  const s = json.data ?? json.supplier ?? json;
  if (!s?.id) return null;
  const photos: { cloudinaryUrl: string; type: string }[] = s.photos ?? [];
  const profilePhoto =
    photos.find((p) => p.type === "PROFILE")?.cloudinaryUrl ??
    photos[0]?.cloudinaryUrl ??
    PLACEHOLDER_PHOTO;
  return {
    id: s.id,
    name: s.name,
    category: s.category,
    city: s.city,
    profilePhoto,
    priceFrom: s.basePriceFrom ?? null,
  };
};

// "14:00" → "15:00"
function addOneHour(time: string): string {
  const [h, m] = time.split(":").map(Number);
  return `${String((h + 1) % 24).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

function toDateOnly(date: Date): string {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

const STEPS = [
  { label: "בחרו מועד" },
  { label: "פרטי הפגישה" },
  { label: "אישור" },
];

const MEETING_TYPES = [
  {
    id: "video",
    label: "שיחת וידאו",
    icon: Video,
    sub: "Zoom / Google Meet",
  },
  {
    id: "phone",
    label: "שיחת טלפון",
    icon: Phone,
    sub: "שיחה ישירה",
  },
  {
    id: "in-person",
    label: "פגישה פנים אל פנים",
    icon: Users,
    sub: "מקום לתיאום",
  },
];

const MEETING_TYPE_LABELS: Record<string, string> = {
  video: "שיחת וידאו",
  phone: "שיחת טלפון",
  "in-person": "פגישה פנים אל פנים",
};

interface PageProps {
  params: Promise<{ supplierId: string }>;
}

export default function BookPage({ params }: PageProps) {
  const { supplierId } = use(params);
  const router = useRouter();

  const { data: supplier, isLoading: supplierLoading } = useSWR(
    `/api/suppliers/${supplierId}`,
    supplierFetcher,
    { revalidateOnFocus: false }
  );

  const [step, setStep] = useState(1);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedTime, setSelectedTime] = useState<string | null>(null);
  const [meetingType, setMeetingType] = useState<string | null>(null);
  const [notes, setNotes] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [authChecked, setAuthChecked] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((json) => {
        if (!json.success) {
          router.replace(
            withReturnTo("/start", `/book/${supplierId}`)
          );
          return;
        }
        setAuthChecked(true);
      })
      .catch(() => setAuthChecked(true));
  }, [router, supplierId]);

  const handleDateTimeSelect = (date: Date | null, time: string | null) => {
    setSelectedDate(date);
    setSelectedTime(time);
  };

  const handleConfirm = async () => {
    if (!supplier || !selectedDate || !selectedTime || !meetingType) return;
    setIsLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/meetings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierId: supplier.id,
          date: toDateOnly(selectedDate),
          startTime: selectedTime,
          endTime: addOneHour(selectedTime),
          meetingType: MEETING_TYPE_ENUM[meetingType] ?? "VIDEO",
          notes: notes || undefined,
        }),
      });

      if (res.status === 401) {
        router.push(withReturnTo("/start", `/book/${supplierId}`));
        return;
      }
      if (res.status === 409) {
        setError("המועד נתפס בינתיים. בחרו מועד אחר.");
        setStep(1);
        return;
      }
      if (!res.ok) {
        setError("משהו השתבש. נסו שוב.");
        return;
      }

      setSuccess(true);
      setTimeout(() => router.push("/dashboard/meetings"), 2000);
    } catch {
      setError("בעיית תקשורת. בדקו את החיבור ונסו שוב.");
    } finally {
      setIsLoading(false);
    }
  };

  if (supplierLoading || !authChecked) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <Spinner size="lg" />
      </div>
    );
  }

  if (!supplier) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface px-5">
        <div className="rise max-w-sm space-y-4 text-center">
          <h1 className="text-3xl font-bold text-text-main">הספק לא נמצא</h1>
          <p className="text-text-muted">ייתכן שהקישור שגוי או שהספק כבר לא פעיל.</p>
          <Button onClick={() => router.push("/search")}>חזרה לחיפוש</Button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-surface px-5">
        <div role="status" className="rise max-w-sm space-y-4 text-center">
          <div className="mx-auto flex h-20 w-20 items-center justify-center rounded-full bg-success-light">
            <CheckCircle className="h-10 w-10 text-success" strokeWidth={1.75} />
          </div>
          <h1 className="text-3xl font-bold text-text-main">הבקשה נשלחה!</h1>
          <p className="text-text-muted">הספק יאשר את הפגישה בהקדם.</p>
          <p className="inline-flex items-center gap-2 text-sm text-text-muted">
            <Loader2 className="h-4 w-4 animate-spin" />
            מעבירים לפגישות שלכם…
          </p>
        </div>
      </div>
    );
  }

  const errorBox = (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-danger/20 bg-danger-light p-4 text-sm font-medium text-danger"
    >
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
      <span>{error}</span>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface px-5 pb-28 pt-6 sm:px-6 sm:pb-16 sm:pt-10">
      <div className="mx-auto max-w-xl">
        {/* Who you are meeting */}
        <div className="rise flex items-center gap-4">
          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-full bg-primary-light shadow-[var(--shadow-card)]">
            <Image src={supplier.profilePhoto} alt="" fill className="object-cover" />
          </div>
          <div className="min-w-0">
            <p className="text-sm text-text-muted">פגישת היכרות עם</p>
            <h1 className="truncate text-2xl font-bold leading-tight text-text-main sm:text-3xl">
              {supplier.name}
            </h1>
            <p className="mt-0.5 text-sm text-text-muted">
              {CATEGORY_LABELS[supplier.category] ?? supplier.category}
              {supplier.city ? ` · ${supplier.city}` : ""}
              {supplier.priceFrom != null && (
                <span className="tnum"> · החל מ־{formatPrice(supplier.priceFrom)}</span>
              )}
            </p>
          </div>
        </div>

        {/* Step progress */}
        <div className="rise mt-8" style={{ "--i": 1 } as React.CSSProperties}>
          <StepProgress steps={STEPS} currentStep={step} />
        </div>

        {error && step !== 3 && <div className="mt-6">{errorBox}</div>}

        {/* Step content */}
        <div
          className="rise mt-6 rounded-3xl border border-border bg-white p-5 shadow-[var(--shadow-card)] sm:p-8"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          {/* ── Step 1: Date + Time ── */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-text-main">בחרו מועד לפגישה</h2>
                <p className="mt-1 text-text-muted">בחרו תאריך ושעה מתאימים</p>
              </div>
              <AvailabilityCalendar
                supplierId={supplier.id}
                onSelectionChange={handleDateTimeSelect}
              />
              <Button
                fullWidth
                size="lg"
                disabled={!selectedDate || !selectedTime}
                onClick={() => setStep(2)}
              >
                המשיכו
              </Button>
            </div>
          )}

          {/* ── Step 2: Meeting type + notes ── */}
          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-text-main">איך תרצו להיפגש?</h2>
                <p className="tnum mt-1 text-text-muted">
                  {selectedDate && formatHebrewDate(selectedDate)} בשעה{" "}
                  <span dir="ltr">{selectedTime}</span>
                </p>
              </div>

              <div role="radiogroup" aria-label="סוג פגישה" className="space-y-2.5">
                {MEETING_TYPES.map(({ id, label, icon: Icon, sub }) => {
                  const active = meetingType === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setMeetingType(id)}
                      className={cn(
                        "flex w-full items-center gap-4 rounded-2xl border p-4 text-start",
                        active
                          ? "border-primary-strong bg-primary-wash"
                          : "border-border-strong/70 bg-white hover:border-primary-strong/60 hover:bg-primary-wash/60"
                      )}
                    >
                      <span
                        className={cn(
                          "flex h-12 w-12 shrink-0 items-center justify-center rounded-xl transition-colors duration-200",
                          active ? "bg-primary-strong text-white" : "bg-primary-wash text-primary-strong"
                        )}
                      >
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold text-text-main">{label}</span>
                        <span className="block text-sm text-text-muted">{sub}</span>
                      </span>
                      <span
                        aria-hidden
                        className={cn(
                          "flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-colors duration-200",
                          active ? "border-primary-strong bg-primary-strong" : "border-border-strong bg-white"
                        )}
                      >
                        {active && <span className="h-2 w-2 rounded-full bg-white" />}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Notes */}
              <div>
                <label htmlFor="booking-notes" className="mb-2 block text-sm font-semibold text-text-main">
                  הערות <span className="font-normal text-text-muted">(לא חובה)</span>
                </label>
                <textarea
                  id="booking-notes"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="ספרו לנו על האירוע שלכם, ואיזה קונספט אתם מחפשים…"
                  rows={4}
                  className="w-full resize-none rounded-xl border border-border-strong/70 bg-white px-4 py-3 text-base text-text-main transition-[border-color,box-shadow] duration-200 placeholder:text-text-muted hover:border-border-strong focus:border-primary-strong focus:outline-none focus:ring-4 focus:ring-primary/15"
                />
              </div>

              <div className="flex gap-3">
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => setStep(1)}
                  className="shrink-0"
                  leftIcon={<ChevronRight className="h-4 w-4" />}
                >
                  חזרה
                </Button>
                <Button fullWidth size="lg" disabled={!meetingType} onClick={() => setStep(3)}>
                  המשיכו
                </Button>
              </div>
            </div>
          )}

          {/* ── Step 3: Confirm ── */}
          {step === 3 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-2xl font-bold text-text-main">אישור פגישה</h2>
                <p className="mt-1 text-text-muted">בדקו את הפרטים ואשרו</p>
              </div>

              {/* Summary */}
              <dl className="divide-y divide-border border-y border-border text-sm">
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-text-muted">ספק</dt>
                  <dd className="text-end font-semibold text-text-main">
                    {supplier.name}
                    <span className="block text-xs font-normal text-text-muted">
                      {CATEGORY_LABELS[supplier.category] ?? supplier.category}
                    </span>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-text-muted">תאריך</dt>
                  <dd className="tnum font-semibold text-text-main">
                    {selectedDate && formatHebrewDate(selectedDate)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-text-muted">שעה</dt>
                  <dd className="ltr tnum font-semibold text-text-main">{selectedTime}</dd>
                </div>
                <div className="flex items-center justify-between gap-4 py-3.5">
                  <dt className="text-text-muted">סוג פגישה</dt>
                  <dd className="font-semibold text-text-main">
                    {meetingType && MEETING_TYPE_LABELS[meetingType]}
                  </dd>
                </div>
                {notes && (
                  <div className="py-3.5">
                    <dt className="mb-1 text-text-muted">הערות</dt>
                    <dd className="whitespace-pre-line leading-relaxed text-text-main">{notes}</dd>
                  </div>
                )}
              </dl>

              <p className="flex items-start gap-2 rounded-xl bg-success-light p-4 text-sm font-medium text-success">
                <CheckCircle className="mt-0.5 h-4 w-4 shrink-0" />
                הפגישה חינמית ואינה מחייבת בחירה בספק
              </p>

              {error && errorBox}

              <div className="flex gap-3">
                <Button
                  variant="secondary"
                  size="lg"
                  onClick={() => setStep(2)}
                  className="shrink-0"
                  leftIcon={<ChevronRight className="h-4 w-4" />}
                >
                  חזרה
                </Button>
                <Button fullWidth size="lg" isLoading={isLoading} onClick={handleConfirm}>
                  אשרו פגישה
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
