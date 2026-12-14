import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { generateOtp, hashOtp, otpBypassEnabled } from "@/lib/auth";
import { sendOtp, devOtpEchoEnabled } from "@/lib/sms";
import { checkOtpIpLimit, clientIp } from "@/lib/otp-ip-limit";
import { normalizeIsraeliPhone } from "@/lib/utils";

const OTP_EXPIRES_MINUTES = parseInt(
  process.env.OTP_EXPIRES_MINUTES ?? "5",
  10
);
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;
const RATE_LIMIT_MAX = 5;

export async function POST(request: NextRequest) {
  try {
    // While OTP bypass is on no SMS is sent, so the tight limits only get in
    // the way of people retrying signup.
    const bypass = otpBypassEnabled();
    if (!(await checkOtpIpLimit(clientIp(request), bypass ? 60 : 10, "send"))) {
      return NextResponse.json(
        { success: false, error: "יותר מדי ניסיונות. נסו שוב מאוחר יותר" },
        { status: 429 }
      );
    }

    const body = await request.json();
    const phone = normalizeIsraeliPhone(String(body.phone ?? ""));

    if (!phone) {
      return NextResponse.json(
        { success: false, error: "מספר טלפון לא תקין" },
        { status: 400 }
      );
    }

    // Login with a number that has no supplier account: send them to signup
    // instead of issuing a code that can only end in an agreement error.
    if (body.intent === "login") {
      const exists = await prisma.supplier.findUnique({ where: { phone }, select: { id: true } });
      if (!exists) {
        return NextResponse.json(
          { success: false, code: "NOT_REGISTERED", error: "המספר עדיין לא רשום כספק. מעבירים אתכם להרשמה." },
          { status: 404 }
        );
      }
    }

    const since = new Date(Date.now() - RATE_LIMIT_WINDOW_MS);
    const recent = await prisma.otp.count({
      where: { phone, createdAt: { gte: since } },
    });
    if (recent >= (bypass ? 30 : RATE_LIMIT_MAX)) {
      return NextResponse.json(
        { success: false, error: "יותר מדי ניסיונות. נסו שוב מאוחר יותר" },
        { status: 429 }
      );
    }

    const otp = generateOtp();
    const hash = await hashOtp(otp);
    const expiresAt = new Date(Date.now() + OTP_EXPIRES_MINUTES * 60 * 1000);

    // Invalidate prior live codes so only the newest is valid (per-phone lockout).
    await prisma.otp.updateMany({
      where: { phone, used: false },
      data: { used: true },
    });

    await Promise.all([
      prisma.otp.create({ data: { phone, hash, expiresAt } }),
      sendOtp(phone, otp),
    ]);

    return NextResponse.json({
      success: true,
      skipOtp: otpBypassEnabled(),
      ...(devOtpEchoEnabled() ? { devOtp: otp } : {}),
    });
  } catch (err) {
    console.error("[POST /api/supplier/auth/send-otp]", err);
    return NextResponse.json(
      { success: false, error: "שגיאה פנימית" },
      { status: 500 }
    );
  }
}
