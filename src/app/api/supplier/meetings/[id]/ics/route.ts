import { NextRequest, NextResponse } from "next/server";
import prisma from "@/lib/prisma";
import { requireSupplierSession } from "@/lib/api-auth";
import { buildMeetingsIcs, ICS_HEADERS, ICS_MEETING_SELECT } from "@/lib/meeting-ics";

// One confirmed meeting as a calendar file: "add to calendar" right now,
// without waiting for the subscribed feed to refresh.
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { session, error } = requireSupplierSession(request);
    if (error) return error;

    const { id } = await params;
    const meeting = await prisma.meeting.findFirst({
      where: { id, supplierId: session.id, status: { in: ["CONFIRMED", "COMPLETED"] } },
      select: ICS_MEETING_SELECT,
    });
    if (!meeting) {
      return NextResponse.json({ success: false, error: "פגישה לא נמצאה" }, { status: 404 });
    }

    return new NextResponse(buildMeetingsIcs([meeting]), {
      headers: { ...ICS_HEADERS, "Content-Disposition": 'attachment; filename="top-eventer-meeting.ics"' },
    });
  } catch (err) {
    console.error("[GET /api/supplier/meetings/[id]/ics]", err);
    return NextResponse.json({ success: false, error: "שגיאה פנימית" }, { status: 500 });
  }
}
