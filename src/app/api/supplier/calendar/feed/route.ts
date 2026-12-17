import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireSupplierSession } from "@/lib/api-auth";
import { APP_URL } from "@/lib/branding";
import { ensureFeedToken, feedPath, newFeedToken } from "@/lib/meeting-ics";

function feedUrl(request: NextRequest, token: string): string {
  const origin = process.env.NODE_ENV === "production" ? APP_URL : request.nextUrl.origin;
  return `${origin}${feedPath(token)}`;
}

// The supplier's private meetings-feed link (created on first request).
export async function GET(request: NextRequest) {
  try {
    const { session, error } = requireSupplierSession(request);
    if (error) return error;
    const token = await ensureFeedToken(session.id);
    return NextResponse.json({ success: true, data: { url: feedUrl(request, token) } });
  } catch (err) {
    console.error("[GET /api/supplier/calendar/feed]", err);
    return NextResponse.json({ success: false, error: "שגיאה פנימית" }, { status: 500 });
  }
}

// Replace the link: the old one stops working at once.
export async function POST(request: NextRequest) {
  try {
    const { session, error } = requireSupplierSession(request);
    if (error) return error;
    const token = newFeedToken();
    await prisma.supplier.update({ where: { id: session.id }, data: { calendarFeedToken: token } });
    return NextResponse.json({ success: true, data: { url: feedUrl(request, token) } });
  } catch (err) {
    console.error("[POST /api/supplier/calendar/feed]", err);
    return NextResponse.json({ success: false, error: "שגיאה פנימית" }, { status: 500 });
  }
}
