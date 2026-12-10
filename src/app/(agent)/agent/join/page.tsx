"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import OtpInput from "@/components/ui/OtpInput";
import TopEventsLogo from "@/components/common/TopEventsLogo";
import SiteFooter from "@/components/common/SiteFooter";
import { normalizeIsraeliPhone, validateIsraeliPhone } from "@/lib/utils";
import { BRAND_NAME } from "@/lib/branding";
import { AGENT_TERMS_URL } from "@/lib/legal";
import { AGENT_REFERRAL_RATE, formatRate } from "@/lib/commission";

const schema = z.object({
  name: z.string().min(2, "שם חייב להכיל לפחות 2 תווים"),
  phone: z
    .string()
    .refine((v) => validateIsraeliPhone(v), "מספר חייב להתחיל ב־05 ולהכיל 10 ספרות"),
  email: z.string().email("כתובת מייל לא תקינה").optional().or(z.literal("")),
});
type FormData = z.infer<typeof schema>;

export default function AgentJoinPage() {
  const [stage, setStage] = useState<"form" | "otp">("form");
  const [isLoading, setIsLoading] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpKey, setOtpKey] = useState(0);
  const [otpError, setOtpError] = useState("");
  const [devOtp, setDevOtp] = useState<string | null>(null);
  const [accepted, setAccepted] = useState(false);
  const [attempted, setAttempted] = useState(false);
  const [phone, setPhone] = useState("");

  const {
    register,
    handleSubmit,
    getValues,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  const onSubmit = async (data: FormData) => {
    setAttempted(true);
    if (!accepted) return;
    const normalized = normalizeIsraeliPhone(data.phone);
    if (!normalized) {
      setOtpError("מספר טלפון לא תקין");
      return;
    }
    setIsLoading(true);
    setOtpError("");
    try {
      const res = await fetch("/api/agent/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone: normalized }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOtpError(json.error ?? "שגיאה בשליחת קוד");
        return;
      }
      setPhone(normalized);
      setDevOtp(json.devOtp ?? null);
      if (json.skipOtp) {
        await handleOtpChange("000000", normalized);
        return;
      }
      setStage("otp");
    } catch {
      setOtpError("שגיאת תקשורת. נסו שוב.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleOtpChange = async (value: string, phoneOverride?: string) => {
    setOtp(value);
    setOtpError("");
    if (value.length !== 6) return;
    setIsLoading(true);
    try {
      const { name, email } = getValues();
      const res = await fetch("/api/agent/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          phone: phoneOverride ?? phone,
          otp: value,
          name,
          ...(email ? { email } : {}),
          agreementAccepted: accepted,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setOtpError(json.error ?? "קוד שגוי");
        setOtp("");
        setOtpKey((k) => k + 1);
        return;
      }
      window.location.href = "/agent/dashboard";
    } catch {
      setOtpError("שגיאת תקשורת. נסו שוב.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between px-5 py-5 sm:px-6">
        <TopEventsLogo href="/" size="md" />
        <Link
          href="/agent/login"
          className="pressable inline-flex min-h-11 items-center rounded-full border border-border-strong bg-white px-5 text-sm font-semibold text-primary-strong hover:bg-primary-wash"
        >
          כניסה
        </Link>
      </header>

      <main className="mx-auto grid w-full max-w-6xl flex-1 items-start gap-10 px-5 pb-16 pt-6 sm:px-6 sm:pb-24 sm:pt-12 lg:grid-cols-[1fr_minmax(0,27rem)] lg:gap-16">
        {/* Pitch */}
        <section className="lg:pt-6">
          <h1
            className="rise text-[2.5rem] font-bold leading-[1.08] text-text-main sm:text-5xl lg:text-[3.25rem]"
          >
            הצטרפות כסוכן/ת
          </h1>
          <p
            className="rise mt-5 max-w-md text-base leading-relaxed text-text-muted sm:text-lg"
            style={{ "--i": 2 } as React.CSSProperties}
          >
            מפנים זוגות וספקים ל־{BRAND_NAME} ומרוויחים מכל עסקה שנסגרה דרך ההפניה שלכם.
          </p>

          <dl
            className="rise mt-8 max-w-md border-t border-border-strong sm:mt-10"
            style={{ "--i": 3 } as React.CSSProperties}
          >
            <div className="flex items-baseline gap-5 border-b border-border-strong py-5">
              <dt className="font-display tnum text-5xl font-medium leading-none text-primary-strong sm:text-6xl" dir="ltr">
                {formatRate(AGENT_REFERRAL_RATE)}
              </dt>
              <dd className="text-base leading-snug text-text-main">
                מכל עסקה שנסגרה דרך ההפניה שלכם
              </dd>
            </div>
            <div className="border-b border-border-strong py-5">
              <dt className="sr-only">תנאי הצטרפות</dt>
              <dd className="text-base text-text-main">ללא צורך בפרופיל ספק.</dd>
            </div>
          </dl>
        </section>

        {/* Form */}
        <div
          className="rise space-y-6 rounded-3xl border border-border bg-white p-6 shadow-[var(--shadow-card-hover)] sm:p-8"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          {stage === "form" ? (
            <>
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
                <Input label="שם מלא" placeholder="השם שלכם" error={errors.name?.message} {...register("name")} />
                <Input
                  label="מספר טלפון"
                  placeholder="05X-XXXXXXX"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  ltr
                  helperText="יישלח אליכם קוד אימות"
                  error={errors.phone?.message ?? otpError}
                  {...register("phone")}
                />
                <Input
                  label="אימייל (אופציונלי)"
                  placeholder="you@example.com"
                  type="email"
                  ltr
                  error={errors.email?.message}
                  {...register("email")}
                />
                <label className="flex cursor-pointer items-start gap-3 border-t border-border pt-4 text-sm leading-relaxed text-text-main">
                  <input
                    type="checkbox"
                    className="mt-0.5 h-5 w-5 shrink-0 rounded accent-primary-strong"
                    checked={accepted}
                    onChange={(e) => setAccepted(e.target.checked)}
                  />
                  <span>
                    קראתי ואני מאשר/ת את{" "}
                    <Link href={AGENT_TERMS_URL} target="_blank" className="font-semibold text-primary-strong underline hover:text-primary-dark">
                      תנאי תוכנית הסוכנים
                    </Link>
                    , לרבות שיעור העמלה ותנאי התשלום.
                  </span>
                </label>
                {attempted && !accepted && (
                  <p role="alert" className="text-sm font-medium text-danger">יש לאשר את תנאי התוכנית כדי להמשיך</p>
                )}
                <Button type="submit" fullWidth size="lg" isLoading={isLoading}>
                  שלחו קוד אימות
                </Button>
              </form>

              <p className="text-center text-sm text-text-muted">
                כבר סוכנים?{" "}
                <Link href="/agent/login" className="font-semibold text-primary-strong underline hover:text-primary-dark">
                  כניסה
                </Link>
              </p>
            </>
          ) : (
            <>
              <div>
                <h2 className="text-2xl font-bold text-text-main">אימות</h2>
                <p className="mt-1 text-sm text-text-muted">
                  הזינו את קוד האימות שנשלח ל־
                  <span dir="ltr" className="tnum font-semibold text-text-main">{phone}</span>
                </p>
              </div>
              <div className="flex flex-col items-center gap-4 py-2">
                {devOtp && (
                  <div className="w-full space-y-1 rounded-xl border border-warning/25 bg-warning-light px-4 py-3 text-center text-sm text-warning">
                    <p className="font-semibold">הקוד שלכם:</p>
                    <p dir="ltr" className="tnum text-2xl font-bold tracking-[0.3em]">{devOtp}</p>
                  </div>
                )}
                <OtpInput key={otpKey} value={otp} onChange={handleOtpChange} error={otpError} disabled={isLoading} autoFocus />
                {isLoading && (
                  <p role="status" className="inline-flex items-center gap-2 text-sm text-text-muted">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    מאמת…
                  </p>
                )}
              </div>
              <Button
                variant="ghost"
                size="sm"
                fullWidth
                onClick={() => {
                  setStage("form");
                  setOtp("");
                  setDevOtp(null);
                  setOtpError("");
                }}
              >
                חזרה
              </Button>
            </>
          )}
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
