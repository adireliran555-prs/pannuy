"use client";

import { useState, useEffect } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { CheckCircle, LogOut } from "lucide-react";
import DashboardLayout from "@/components/common/DashboardLayout";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import DatePickerField from "@/components/ui/DatePickerField";
import MultiSelectDropdown from "@/components/ui/MultiSelectDropdown";
import { REGIONS } from "@/lib/regions";
import { getEventContext } from "@/lib/event-context";

const REGION_OPTIONS = REGIONS.map((r) => ({ value: r.id, label: r.label }));

const schema = z.object({
  name: z.string().min(2, "שם חייב להכיל לפחות 2 תווים"),
  weddingDate: z.string().optional(),
  weddingAreas: z.array(z.string()).optional(),
});

type FormData = z.infer<typeof schema>;

interface UserProfile {
  id: string;
  name: string;
  phone: string;
  weddingDate: string | null;
  weddingArea: string | null;
}

export default function ProfilePage() {
  const [isLoading, setIsLoading] = useState(false);
  const [isFetching, setIsFetching] = useState(true);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [eventType, setEventType] = useState<string | undefined>(undefined);

  useEffect(() => {
    setEventType(getEventContext()?.eventType);
  }, []);

  const {
    register,
    handleSubmit,
    setValue,
    watch,
    reset,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  useEffect(() => {
    fetch("/api/users/profile")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.user) {
          const u = json.user as UserProfile;
          setProfile(u);
          reset({
            name: u.name,
            weddingDate: u.weddingDate ? u.weddingDate.split("T")[0] : "",
            weddingAreas: u.weddingArea
              ? u.weddingArea.split(",").map((a) => a.trim()).filter(Boolean)
              : [],
          });
        }
      })
      .finally(() => setIsFetching(false));
  }, [reset]);

  const onSubmit = async (data: FormData) => {
    setIsLoading(true);
    setSaveError(null);
    try {
      const res = await fetch("/api/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: data.name,
          weddingDate: data.weddingDate || undefined,
          weddingArea:
            data.weddingAreas && data.weddingAreas.length > 0
              ? data.weddingAreas.join(",")
              : undefined,
        }),
      });
      if (res.ok) {
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 3000);
      } else {
        setSaveError("השמירה נכשלה. נסו שוב.");
      }
    } catch {
      setSaveError("שגיאת תקשורת. נסו שוב.");
    } finally {
      setIsLoading(false);
    }
  };

  const initials = profile?.name?.charAt(0) ?? "?";

  return (
    <DashboardLayout>
      <div className="space-y-6 max-w-lg">
        {/* Header */}
        <div className="rise">
          <h1 className="text-2xl font-bold text-text-main sm:text-3xl">
            הפרופיל שלי
          </h1>
          <p className="mt-1 text-text-muted">
            עדכנו את הפרטים שלכם
          </p>
        </div>

        {/* Success toast */}
        {saveSuccess && (
          <div role="status" className="rise flex items-center gap-3 rounded-xl border border-success/20 bg-success-light px-4 py-3 text-sm font-semibold text-success">
            <CheckCircle className="h-5 w-5" />
            הפרופיל עודכן בהצלחה
          </div>
        )}

        {/* Profile card */}
        <div className="rise rounded-2xl border border-border bg-white p-5 shadow-[var(--shadow-card)] sm:p-6" style={{ "--i": 1 } as React.CSSProperties}>
          {/* Avatar */}
          <div className="flex items-center gap-4 pb-6 mb-6 border-b border-border">
            <div className="font-display flex h-16 w-16 flex-shrink-0 items-center justify-center rounded-full bg-ink text-2xl font-bold text-primary">
              {initials}
            </div>
            <div>
              <p className="font-display text-xl font-bold leading-tight text-text-main">{profile?.name ?? "…"}</p>
              <p className="text-text-muted text-sm">
                {eventType === undefined || eventType === "wedding" ? "זוג בדרך" : "האירוע שלכם"}
              </p>
            </div>
          </div>

          {isFetching ? (
            <div className="space-y-4">
              {[1, 2, 3].map((i) => (
                <div key={i} className="skeleton-shimmer h-12 rounded-xl" />
              ))}
            </div>
          ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              {/* Name */}
              <Input
                label="שם מלא"
                placeholder="שם פרטי ושם משפחה"
                error={errors.name?.message}
                {...register("name")}
              />

              {/* Phone — read only */}
              <div className="space-y-1.5">
                <label className="text-sm font-semibold text-text-main">
                  מספר טלפון
                </label>
                <div className="tnum flex h-12 items-center gap-3 rounded-xl border border-border bg-surface px-4 text-base text-text-muted" dir="ltr">
                  {profile?.phone ?? ""}
                  <span className="text-xs font-medium text-text-muted me-auto" dir="rtl">
                    (לא ניתן לשינוי)
                  </span>
                </div>
              </div>

              {/* Wedding date */}
              <div className="space-y-1.5">
                <label className="block text-sm font-semibold text-text-main">
                  תאריך האירוע
                </label>
                <DatePickerField
                  value={watch("weddingDate") ?? ""}
                  onChange={(d) => setValue("weddingDate", d, { shouldValidate: true })}
                  placeholder="בחרו את תאריך האירוע"
                  modalTitle="מתי האירוע?"
                />
              </div>

              {/* Event area — same region taxonomy the search filters use */}
              <MultiSelectDropdown
                label="אזור האירוע"
                values={watch("weddingAreas") ?? []}
                onChange={(vals) => setValue("weddingAreas", vals, { shouldDirty: true })}
                options={REGION_OPTIONS}
                placeholder="בחרו אזור או כמה אזורים"
              />

              {saveError && (
                <p role="alert" className="rounded-xl border border-danger/20 bg-danger-light px-4 py-3 text-sm font-medium text-danger">
                  {saveError}
                </p>
              )}

              <Button
                type="submit"
                fullWidth
                size="lg"
                isLoading={isLoading}
                className="mt-2"
              >
                שמרו שינויים
              </Button>
            </form>
          )}
        </div>

        {/* Account actions */}
        <div className="rise rounded-2xl border border-border bg-white p-5 sm:p-6" style={{ "--i": 2 } as React.CSSProperties}>
          <h2 className="text-lg font-bold text-text-main">
            הגדרות חשבון
          </h2>
          <button
            type="button"
            className="-ms-3 mt-2 inline-flex min-h-11 items-center gap-2 rounded-full px-3 text-sm font-semibold text-danger hover:bg-danger-light"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              window.location.href = "/start";
            }}
          >
            <LogOut className="h-4 w-4" />
            התנתקו
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
}
