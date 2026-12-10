"use client";

import { useState } from "react";
import { Shield, ArrowLeft } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import OtpInput from "@/components/ui/OtpInput";

export default function AdminLoginPage() {
  const [step, setStep] = useState<"phone" | "otp">("phone");
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const sendOtp = async () => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone }),
      });
      const j = await res.json();
      if (!res.ok || !j.success) {
        setError(j.error ?? "שגיאה");
      } else {
        if (j.skipOtp) {
          await verify("000000");
          return;
        }
        setStep("otp");
        // Dev mode (no SMS configured): the code comes back in the response —
        // fill it in and log straight in.
        if (j.devOtp) {
          setOtp(j.devOtp);
          verify(j.devOtp);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  const verify = async (code: string) => {
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/admin/auth/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ phone, otp: code }),
      });
      const j = await res.json();
      if (!res.ok || !j.success) {
        setError(j.error ?? "קוד שגוי");
      } else {
        // Hard navigation so the admin cookie is sent and middleware
        // re-evaluates server-side.
        window.location.href = "/admin";
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-surface px-4 py-10">
      <div className="rise w-full max-w-sm rounded-3xl border border-border bg-white p-7 shadow-[var(--shadow-card-hover)] sm:p-8">
        <div className="mb-5 flex justify-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-ink text-primary">
            <Shield className="h-6 w-6" />
          </span>
        </div>
        <h1 className="text-center text-3xl font-bold text-text-main">פאנל ניהול</h1>
        <p className="text-text-muted text-sm text-center mt-1 mb-6">
          {step === "phone" ? "התחברו עם הטלפון שלכם" : <>הזינו את הקוד שנשלח ל־<span dir="ltr">{phone}</span></>}
        </p>

        {step === "phone" ? (
          <form
            onSubmit={(e) => { e.preventDefault(); sendOtp(); }}
            className="space-y-4"
          >
            <Input
              label="טלפון"
              type="tel"
              ltr
              placeholder="0501234567"
              value={phone}
              onChange={(e) => setPhone(e.target.value.replace(/\D/g, "").slice(0, 10))}
              error={error ?? undefined}
              autoFocus
            />
            <Button
              type="submit"
              fullWidth
              isLoading={loading}
              disabled={!/^05\d{8}$/.test(phone)}
            >
              שלחו לי קוד
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </form>
        ) : (
          <div className="space-y-4">
            <OtpInput
              value={otp}
              onChange={(v) => {
                setOtp(v);
                if (v.length === 6) verify(v);
              }}
            />
            {error && <p role="alert" className="text-center text-sm font-medium text-danger">{error}</p>}
            <button
              type="button"
              className="flex min-h-11 w-full items-center justify-center rounded-full text-sm font-semibold text-text-muted hover:bg-primary-wash hover:text-text-main"
              onClick={() => { setStep("phone"); setOtp(""); setError(null); }}
            >
              חזרה
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
