import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { buildMeetingsIcs, loadFeedMeetings, ICS_HEADERS } from "@/lib/meeting-ics";

// Private meetings feed. Calendar apps (iPhone, Outlook) fetch it on their own
// schedule with no cookies, so the long random token in the URL is the only
// credential; the supplier can replace it from the calendar page.
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  try {
    const raw = (await params).token;
    const token = raw.replace(/\.ics$/i, "");
    if (!/^[A-Za-z0-9_-]{24,64}$/.test(token)) {
      return new NextResponse("Not found", { status: 404 });
    }

    const supplier = await prisma.supplier.findUnique({
      where: { calendarFeedToken: token },
      select: { id: true },
    });
    if (!supplier) return new NextResponse("Not found", { status: 404 });

    const meetings = await loadFeedMeetings(supplier.id);
    return new NextResponse(buildMeetingsIcs(meetings), {
      headers: { ...ICS_HEADERS, "Content-Disposition": 'inline; filename="top-eventer.ics"' },
    });
  } catch (err) {
    console.error("[GET /api/cal/[token]]", err);
    return new NextResponse("Server error", { status: 500 });
  }
}
