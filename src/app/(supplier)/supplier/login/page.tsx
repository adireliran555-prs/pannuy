"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import OtpInput from "@/components/ui/OtpInput";
import { normalizeIsraeliPhone, validateIsraeliPhone } from "@/lib/utils";
import TopEventsLogo from "@/components/common/TopEventsLogo";
import { BRAND_NAME } from "@/lib/branding";

const schema = z.object({
  phone: z
    .string()
    .refine(validateIsraeliPhone, "מספר חייב להתחיל ב־05 ולהכיל 10 ספרות"),
});

type FormData = z.infer<typeof schema>;

async function postJson<T>(url: string, body: unknown, timeoutMs = 20_000): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(body),
      signal: controller.signal,
    });
    const json = (await res.json().catch(() => ({}))) as T & { error?: string; code?: string };
    if (!res.ok) {
      throw Object.assign(new Error(json.error ?? "שגיאה בשרת"), { code: json.code });
    }
    return json;
  } catch (err) {
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new Error("הבקשה ארכה יותר מדי. בדקו חיבור לאינטרנט ונסו שוב.");
    }
    if (err instanceof Error) throw err;
    throw new Error("שגיאת תקשורת. נסו שוב.");
  } finally {
    clearTimeout(timer);
  }
}

export default function SupplierLoginPage() {
  const [stage, setStage] = useState<"form" | "otp">("form");
  const [otp, setOtp] = useState("");
  const [otpError, setOtpError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [phone, setPhone] = useState("");
  const [resendCooldown, setResendCooldown] = useState(0);
  const [otpKey, setOtpKey] = useState(0);
  const [devOtp, setDevOtp] = useState<string | null>(null);

  const RESEND_COOLDOWN = 45;

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  useEffect(() => {
    fetch("/api/supplier/auth/me", { credentials: "include" })
      .then((r) => r.json())
      .then((json) => {
        if (json.success) window.location.href = "/supplier/dashboard";
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const t = setInterval(() => {
      setResendCooldown((c) => (c <= 1 ? 0 : c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [resendCooldown]);

  const sendCode = async (rawPhone: string) => {
    const normalized = normalizeIsraeliPhone(rawPhone);
    if (!normalized) {
      setOtpError("מספר טלפון לא תקין");
      return;
    }

    setIsLoading(true);
    setOtpError("");
    try {
      const json = await postJson<{ success: boolean; devOtp?: string; skipOtp?: boolean }>(
        "/api/supplier/auth/send-otp",
        { phone: normalized, intent: "login" }
      );
      setPhone(normalized);
      if (json.skipOtp) {
        await handleOtpChange("000000", normalized);
        return;
      }
      setStage("otp");
      setOtp("");
      setOtpKey((k) => k + 1);
      setResendCooldown(RESEND_COOLDOWN);
      setDevOtp(json.devOtp ?? null);
    } catch (err) {
      // Not a supplier yet: continue in the signup flow with the number filled in.
      if ((err as { code?: string }).code === "NOT_REGISTERED") {
        window.location.assign(`/supplier/join?phone=${encodeURIComponent(rawPhone.trim())}`);
        return;
      }
      setOtpError(err instanceof Error ? err.message : "שגיאה בשליחת קוד");
    } finally {
      setIsLoading(false);
    }
  };

  const onSubmit = async (data: FormData) => {
    await sendCode(data.phone);
  };

  const handleOtpChange = async (value: string, phoneOverride?: string) => {
    setOtp(value);
    setOtpError("");
    if (value.length !== 6) return;

    setIsLoading(true);
    try {
      await postJson("/api/supplier/auth/verify-otp", { phone: phoneOverride ?? phone, otp: value });
      window.location.href = "/supplier/dashboard";
    } catch (err) {
      setOtpError(err instanceof Error ? err.message : "קוד שגוי");
      setOtp("");
      setOtpKey((k) => k + 1);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden px-4 py-12">
      <div aria-hidden className="absolute inset-0 bg-[radial-gradient(120%_80%_at_85%_0%,#F3E4D0_0%,transparent_60%)]" />
      <div className="relative w-full max-w-md">
        <div className="rise text-center mb-8">
          <TopEventsLogo href="/" size="lg" />
          <p className="text-text-muted text-sm mt-1">פאנל ספקים</p>
        </div>

        <div className="rise bg-white rounded-3xl border border-border shadow-[var(--shadow-card-hover)] p-6 sm:p-8 space-y-6" style={{ "--i": 1 } as React.CSSProperties}>
          {stage === "form" ? (
            <>
              <div>
                <h1 className="text-2xl font-bold text-text-main">
                  כניסה לפאנל הספקים
                </h1>
                <p className="text-text-muted text-sm mt-1">
                  הכניסו את מספר הטלפון שלכם
                </p>
              </div>

              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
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

                <Button type="submit" fullWidth size="lg" isLoading={isLoading}>
                  שלחו קוד אימות
                </Button>
              </form>

              <p className="text-center text-sm text-text-muted">
                עדיין לא נרשמתם?{" "}
                <Link href="/supplier/join" className="text-primary-strong font-semibold underline">
                  הצטרפו ל־{BRAND_NAME}
                </Link>
              </p>
            </>
          ) : (
            <>
              <div>
                <h1 className="text-2xl font-bold text-text-main">אימות</h1>
                <p className="text-text-muted text-sm mt-1">
                  הזינו את קוד האימות שנשלח ל־
                  <span dir="ltr" className="font-semibold text-text-main">
                    {phone}
                  </span>
                </p>
              </div>

              <div className="flex flex-col items-center gap-4 py-4">
                {devOtp && (
                  <div className="w-full text-center bg-warning-light border border-warning/25 rounded-xl px-4 py-3 text-sm text-warning space-y-1">
                    <p className="font-bold">הקוד שלכם:</p>
                    <p dir="ltr" className="tnum font-bold tracking-[0.3em] text-2xl">
                      {devOtp}
                    </p>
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
                  <p role="status" className="text-sm text-text-muted">מאמת…</p>
                )}
              </div>

              <div className="flex flex-col items-center gap-2">
                <p className="text-sm text-text-muted">לא קיבלתם?</p>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => sendCode(phone)}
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
                  setDevOtp(null);
                  setResendCooldown(0);
                  setOtpError("");
                }}
              >
                שנו מספר טלפון
              </Button>
            </>
          )}
        </div>

        <p className="text-center text-sm text-text-muted mt-6">
          לקוחות?{" "}
          <Link href="/start" className="inline-flex min-h-11 items-center font-semibold text-primary-strong underline">
            כניסה ללקוחות
          </Link>
        </p>
      </div>
    </div>
  );
}
