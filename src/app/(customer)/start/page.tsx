"use client";

import { useState, useEffect, Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Loader2, Phone, User } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import OtpInput from "@/components/ui/OtpInput";
import StepProgress from "@/components/ui/StepProgress";
import { validateIsraeliPhone } from "@/lib/utils";
import TopEventsLogo from "@/components/common/TopEventsLogo";
import { returnToFromSearch, sanitizeReturnTo } from "@/lib/return-to";
import { getEventContext } from "@/lib/event-context";

const schema = z.object({
  // Name is only required when registering; "already have an account" mode skips it.
  name: z.string().optional(),
  phone: z
    .string()
    .min(10, "מספר טלפון לא תקין")
    .refine((v) => validateIsraeliPhone(v), "מספר חייב להתחיל ב־05 ולהכיל 10 ספרות"),
});

type FormData = z.infer<typeof schema>;

const STEPS = [
  { label: "פרטים אישיים" },
  { label: "אימות" },
];

export default function StartPage() {
  return (
    <Suspense>
      <StartPageContent />
    </Suspense>
  );
}

function StartPageContent() {
  const searchParams = useSearchParams();
  const returnTo = returnToFromSearch(searchParams.toString());
  const [stage, setStage] = useState<"form" | "otp">("form");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<FormData | null>(null);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpKey, setOtpKey] = useState(0);
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [nameError, setNameError] = useState("");

  const RESEND_COOLDOWN = 45;

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => {
      setResendCooldown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({
    resolver: zodResolver(schema),
  });

  const onSubmit = async (data: FormData) => {
    setNameError("");
    if (mode === "signup" && (data.name ?? "").trim().length < 2) {
      setNameError("שם חייב להכיל לפחות 2 תווים");
      return;
    }
    setIsLoading(true);
    setOtpError("");
    try {
      const res = await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: data.phone }),
      });
      const json = await res.json();
      if (!res.ok) {
        setOtpError(json.error ?? "שגיאה בשליחת קוד");
        return;
      }
      setFormData(data);
      if (json.skipOtp) {
        await handleOtpChange("000000", data);
        return;
      }
      setStage("otp");
      setResendCooldown(RESEND_COOLDOWN);
      setDevOtp(json.devOtp ?? null);
    } catch {
      setOtpError("שגיאת תקשורת. נסו שוב.");
    } finally {
      setIsLoading(false);
    }
  };

  // `dataOverride` lets the bypass path verify right after send-otp, before the
  // formData state update has landed.
  const handleOtpChange = async (value: string, dataOverride?: FormData) => {
    const fd = dataOverride ?? formData;
    setOtp(value);
    setOtpError("");

    if (value.length === 6) {
      setIsLoading(true);
      try {
        const res = await fetch("/api/auth/verify-otp", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            phone: fd?.phone,
            otp: value,
            ...(mode === "signup" && fd?.name ? { name: fd.name.trim() } : {}),
            loginOnly: mode === "login",
          }),
        });
        const json = await res.json();
        if (!res.ok) {
          setOtpError(json.error ?? "קוד שגוי. נסו שנית.");
          setOtp("");
          setOtpKey((k) => k + 1);
          return;
        }
        const user = json.user;
        const safeReturn = sanitizeReturnTo(returnTo);

        // Event details (type/date/area) are now collected up-front on the
        // homepage and kept in event-context — persist them to the profile so
        // the separate "event details" step is unnecessary.
        const ctx = getEventContext();
        if (ctx?.date && !user?.weddingDate) {
          await fetch("/api/users/profile", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              weddingDate: ctx.date,
              weddingArea: ctx.areas.join(","),
            }),
          }).catch(() => {});
        }

        if (safeReturn) {
          window.location.href = safeReturn;
          return;
        }
        // Fallback only for direct logins with no prior search and no profile.
        if (!user?.weddingDate && !ctx?.date) {
          window.location.href = "/start/wedding";
          return;
        }
        // Discovery-first: send users into search with whatever event context
        // we have, so they can find and book suppliers right away.
        const params = new URLSearchParams();
        const date = ctx?.date || user?.weddingDate || "";
        const areas = ctx?.areas?.length
          ? ctx.areas
          : user?.weddingArea
            ? String(user.weddingArea).split(",").filter(Boolean)
            : [];
        if (date) params.set("date", date);
        if (areas.length > 0) params.set("areas", areas.join(","));
        if (ctx?.eventType) params.set("eventType", ctx.eventType);
        const query = params.toString();
        window.location.href = query ? `/search?${query}` : "/search";
      } catch {
        setOtpError("שגיאת תקשורת. נסו שוב.");
        setOtp("");
        setOtpKey((k) => k + 1);
      } finally {
        setIsLoading(false);
      }
    }
  };

  const resendOtp = async () => {
    if (resendCooldown > 0) return;
    setOtp("");
    setOtpError("");
    setOtpKey((k) => k + 1);
    setIsLoading(true);
    try {
      await fetch("/api/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: formData?.phone }),
      });
      setResendCooldown(RESEND_COOLDOWN);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-[100svh] items-center justify-center bg-surface px-4 py-10 sm:py-12">
      <div className="w-full max-w-md">
        {/* Logo */}
        <div className="rise mb-7 text-center">
          <TopEventsLogo href="/" size="lg" />
          <p className="mt-2 text-sm text-text-muted">
            מצאו את הספקים המושלמים לאירוע שלכם
          </p>
        </div>

        {/* Card */}
        <div
          className="rise space-y-6 rounded-3xl border border-border bg-white p-6 shadow-[var(--shadow-card-hover)] sm:p-8"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          {/* Step progress */}
          <div className="pb-3">
            <StepProgress
              steps={STEPS}
              currentStep={stage === "form" ? 1 : 2}
            />
          </div>

          {stage === "form" ? (
            <>
              <div>
                <h1 className="text-3xl font-bold text-text-main">
                  {mode === "signup" ? "היי! נשמח להכיר" : "ברוכים השבים"}
                </h1>
                <p className="mt-1.5 text-text-muted">
                  {mode === "signup"
                    ? "מלאו פרטים בסיסיים כדי להמשיך"
                    : "הזינו את מספר הטלפון שאיתו נרשמתם"}
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                {mode === "signup" && (
                  <div className="relative">
                    <Input
                      label="שם מלא"
                      placeholder="שם פרטי ושם משפחה"
                      className="ps-10"
                      error={nameError || errors.name?.message}
                      {...register("name")}
                    />
                    <User className="pointer-events-none absolute start-3.5 top-[2.9rem] h-4 w-4 -translate-y-1/2 text-text-muted" />
                  </div>
                )}

                <div className="relative">
                  <Input
                    label="מספר טלפון"
                    placeholder="05X-XXXXXXX"
                    type="text"
                    inputMode="tel"
                    ltr
                    className="ps-10"
                    error={errors.phone?.message}
                    helperText="יישלח אליכם קוד אימות"
                    {...register("phone")}
                  />
                  <Phone className="pointer-events-none absolute start-3.5 top-[2.9rem] h-4 w-4 -translate-y-1/2 text-text-muted" />
                </div>

                <Button
                  type="submit"
                  fullWidth
                  isLoading={isLoading}
                  size="lg"
                  className="mt-2"
                >
                  המשיכו
                </Button>
                {otpError && (
                  <p role="alert" className="text-center text-sm font-medium text-danger">
                    {otpError}
                  </p>
                )}
              </form>

              <p className="text-center text-sm text-text-muted">
                בלחיצה על &apos;המשיכו&apos; מסכימים ל
                <Link href="/terms" className="font-semibold text-primary-strong underline">
                  תנאי השימוש
                </Link>
              </p>
            </>
          ) : (
            <>
              <div>
                <h1 className="text-3xl font-bold text-text-main">
                  אימות מספר טלפון
                </h1>
                <p className="mt-1.5 text-text-muted">
                  שלחנו קוד אימות למספר{" "}
                  <span dir="ltr" className="tnum font-semibold text-text-main">
                    {formData?.phone}
                  </span>
                </p>
              </div>

              <div className="flex flex-col items-center gap-4 py-4">
                {devOtp && (
                  <div className="w-full rounded-xl border border-warning/20 bg-warning-light px-4 py-2 text-center text-sm text-warning">
                    הקוד שלכם:{" "}
                    <span dir="ltr" className="tnum font-bold tracking-[0.2em]">{devOtp}</span>
                  </div>
                )}
                <OtpInput
                  key={otpKey}
                  value={otp}
                  onChange={handleOtpChange}
                  error={otpError}
                  disabled={isLoading}
                  autoFocus
                />
                {isLoading && (
                  <p role="status" className="inline-flex items-center gap-2 text-sm text-text-muted">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    מאמת…
                  </p>
                )}
              </div>

              <div className="flex flex-col items-center gap-2">
                <p className="text-sm text-text-muted">לא קיבלתם?</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={resendOtp}
                  isLoading={isLoading}
                  disabled={isLoading || resendCooldown > 0}
                >
                  {resendCooldown > 0
                    ? `שליחה חוזרת בעוד ${resendCooldown} שניות`
                    : "שלחו שנית"}
                </Button>
              </div>

              <Button
                variant="ghost"
                size="sm"
                fullWidth
                onClick={() => {
                  setStage("form");
                  setOtp("");
                  setOtpError("");
                  setDevOtp(null);
                  setResendCooldown(0);
                }}
              >
                שנו מספר טלפון
              </Button>
            </>
          )}
        </div>

        {/* Footer note */}
        {stage === "form" && (
          <p className="mt-4 text-center text-sm text-text-muted">
            {mode === "signup" ? (
              <>
                יש לכם כבר חשבון?{" "}
                <button
                  type="button"
                  onClick={() => { setMode("login"); setOtpError(""); setNameError(""); }}
                  className="inline-flex min-h-11 items-center rounded px-1 font-bold text-primary-strong underline hover:text-primary-dark"
                >
                  לחצו כאן
                </button>{" "}
                להתחברות עם מספר הטלפון בלבד.
              </>
            ) : (
              <>
                עדיין אין לכם חשבון?{" "}
                <button
                  type="button"
                  onClick={() => { setMode("signup"); setOtpError(""); }}
                  className="inline-flex min-h-11 items-center rounded px-1 font-bold text-primary-strong underline hover:text-primary-dark"
                >
                  הירשמו כאן
                </button>
              </>
            )}
          </p>
        )}
      </div>
    </div>
  );
}
