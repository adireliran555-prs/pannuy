// Outgoing calendar data: the supplier's confirmed meetings as iCalendar text.
// Used by the private subscription feed (iPhone / Outlook subscribe to it once)
// and by the per-meeting "add to calendar" download.
import { randomBytes } from "crypto";
import prisma from "@/lib/prisma";
import { APP_URL, BRAND_NAME } from "@/lib/branding";
import { israelWallClockToInstant } from "@/lib/timezone";

export const OWN_FEED_UID_SUFFIX = "@topeventer.co.il";
export const FEED_CALENDAR_NAME = `${BRAND_NAME} — פגישות`;
/** Past meetings stay in the feed this long, so the calendar keeps a history. */
const FEED_HISTORY_DAYS = 60;

const MEETING_TYPE_HE: Record<string, string> = {
  VIDEO: "שיחת וידאו",
  PHONE: "שיחת טלפון",
  IN_PERSON: "פגישה פנים אל פנים",
};

export interface IcsMeeting {
  id: string;
  requestedDate: Date;
  startTime: string;
  endTime: string;
  meetingType: string;
  customerNotes: string | null;
  updatedAt: Date;
  customer: { name: string; phone: string };
}

export const ICS_MEETING_SELECT = {
  id: true,
  requestedDate: true,
  startTime: true,
  endTime: true,
  meetingType: true,
  customerNotes: true,
  updatedAt: true,
  customer: { select: { name: true, phone: true } },
} as const;

function escapeText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

/** RFC 5545: lines are at most 75 octets; continuation lines start with a space. */
function fold(line: string): string {
  const out: string[] = [];
  let current = "";
  let bytes = 0;
  for (const ch of line) {
    const size = Buffer.byteLength(ch, "utf8");
    if (bytes + size > (out.length === 0 ? 75 : 74)) {
      out.push(current);
      current = "";
      bytes = 0;
    }
    current += ch;
    bytes += size;
  }
  out.push(current);
  return out.join("\r\n ");
}

function utcStamp(d: Date): string {
  return d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
}

function meetingEvent(m: IcsMeeting): string[] {
  const date = m.requestedDate.toISOString().slice(0, 10);
  const start = israelWallClockToInstant(date, m.startTime);
  let end = israelWallClockToInstant(date, m.endTime);
  if (end <= start) end = new Date(start.getTime() + 30 * 60_000);

  const type = MEETING_TYPE_HE[m.meetingType] ?? m.meetingType;
  const videoUrl = m.meetingType === "VIDEO" ? `${APP_URL}/meet/${m.id}` : null;
  const description = [
    `סוג פגישה: ${type}`,
    `לקוח: ${m.customer.name}`,
    `טלפון: ${m.customer.phone}`,
    videoUrl ? `קישור לשיחת הווידאו: ${videoUrl}` : null,
    m.customerNotes ? `הערות: ${m.customerNotes}` : null,
    `נקבע דרך ${BRAND_NAME}`,
  ]
    .filter(Boolean)
    .join("\n");

  return [
    "BEGIN:VEVENT",
    `UID:meeting-${m.id}${OWN_FEED_UID_SUFFIX}`,
    `DTSTAMP:${utcStamp(m.updatedAt)}`,
    `LAST-MODIFIED:${utcStamp(m.updatedAt)}`,
    `DTSTART:${utcStamp(start)}`,
    `DTEND:${utcStamp(end)}`,
    `SUMMARY:${escapeText(`${BRAND_NAME}: ${type} — ${m.customer.name}`)}`,
    `DESCRIPTION:${escapeText(description)}`,
    ...(videoUrl ? [`URL:${videoUrl}`] : []),
    "STATUS:CONFIRMED",
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escapeText(`${type} — ${m.customer.name}`)}`,
    "TRIGGER:-PT30M",
    "END:VALARM",
    "END:VEVENT",
  ];
}

export function buildMeetingsIcs(meetings: IcsMeeting[]): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Top Eventer//Meetings//HE",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeText(FEED_CALENDAR_NAME)}`,
    "X-WR-TIMEZONE:Asia/Jerusalem",
    // A hint only: each calendar app decides how often it really refreshes.
    "REFRESH-INTERVAL;VALUE=DURATION:PT15M",
    "X-PUBLISHED-TTL:PT15M",
    ...meetings.flatMap(meetingEvent),
    "END:VCALENDAR",
  ];
  return lines.map(fold).join("\r\n") + "\r\n";
}

/** Confirmed meetings (and recently completed ones) of one supplier. */
export async function loadFeedMeetings(supplierId: string): Promise<IcsMeeting[]> {
  const since = new Date(Date.now() - FEED_HISTORY_DAYS * 86_400_000);
  return prisma.meeting.findMany({
    where: {
      supplierId,
      status: { in: ["CONFIRMED", "COMPLETED"] },
      requestedDate: { gte: since },
    },
    orderBy: { requestedDate: "asc" },
    take: 500,
    select: ICS_MEETING_SELECT,
  });
}

export function newFeedToken(): string {
  return randomBytes(24).toString("base64url");
}

/** The supplier's feed token, created on first use. */
export async function ensureFeedToken(supplierId: string): Promise<string> {
  const supplier = await prisma.supplier.findUnique({
    where: { id: supplierId },
    select: { calendarFeedToken: true },
  });
  if (supplier?.calendarFeedToken) return supplier.calendarFeedToken;
  const token = newFeedToken();
  await prisma.supplier.update({ where: { id: supplierId }, data: { calendarFeedToken: token } });
  return token;
}

export function feedPath(token: string): string {
  return `/api/cal/${token}.ics`;
}

export const ICS_HEADERS = {
  "Content-Type": "text/calendar; charset=utf-8",
  "Cache-Control": "private, no-store",
  "X-Robots-Tag": "noindex",
} as const;
