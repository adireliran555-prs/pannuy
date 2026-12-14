import { NextRequest, NextResponse } from "next/server";
import { PUBLIC_PHOTO_WHERE } from "@/lib/photo-pii";
import prisma from "@/lib/prisma";
import { requireCustomerSession } from "@/lib/api-auth";
import { invalidateAvailabilityCache } from "@/lib/availability";
import { createOrUpdateReferral } from "@/lib/referrals";
import { MeetingType, MeetingStatus, ReferralChannel, Prisma } from "@prisma/client";
import { z } from "zod";
import { logEventAsync, requestMeta, ActivityType } from "@/lib/activity";

const timeRe = /^([01]\d|2[0-3]):[0-5]\d$/;
const createSchema = z
  .object({
    supplierId: z.string().min(1),
    date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    startTime: z.string().regex(timeRe),
    endTime: z.string().regex(timeRe),
    // New meetings are video or phone only; IN_PERSON stays in the enum for old rows.
    meetingType: z.enum([MeetingType.VIDEO, MeetingType.PHONE]).optional(),
    notes: z.string().max(2000).optional().nullable(),
  })
  .refine((v) => v.endTime > v.startTime, { path: ["endTime"] });

// Sentinel used to bail out of the booking transaction when the requested slot
// is already taken. Caught below and translated to a 409.
const SLOT_TAKEN = "SLOT_TAKEN";

export async function POST(request: NextRequest) {
  try {
    const { session, error } = requireCustomerSession(request);
    if (error) return error;

    const parsed = createSchema.safeParse(await request.json().catch(() => null));
    if (!parsed.success) {
      const missing = parsed.error.issues.some((i) => i.code === "invalid_type");
      return NextResponse.json(
        { success: false, error: missing ? "שדות חסרים" : "זמני הפגישה לא תקינים" },
        { status: 400 }
      );
    }
    const { supplierId, date, startTime, endTime, meetingType, notes } = parsed.data;
    const validMeetingType = meetingType ?? MeetingType.VIDEO;

    // Verify supplier exists
    const supplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
      select: { id: true, isActive: true, slug: true },
    });

    if (!supplier || !supplier.isActive) {
      return NextResponse.json(
        { success: false, error: "ספק לא נמצא" },
        { status: 404 }
      );
    }

    const dateObj = new Date(`${date}T00:00:00Z`);
    if (Number.isNaN(dateObj.getTime())) {
      return NextResponse.json(
        { success: false, error: "תאריך לא תקין" },
        { status: 400 }
      );
    }

    // Resolve affiliate referral from cookie
    const refCode = request.cookies.get("pannuy_ref")?.value ?? null;
    let referredBySupplierId: string | null = null;
    if (refCode) {
      const referrer = await prisma.supplier.findUnique({
        where: { affiliateCode: refCode },
        select: { id: true },
      });
      // Only attribute if the referrer is a different supplier than the one being booked
      if (referrer && referrer.id !== supplierId) {
        referredBySupplierId = referrer.id;
      }
    }

    // Availability check, meeting create, notification, and slot block all run
    // in ONE serializable transaction so two concurrent bookings for the same
    // (supplier, date, startTime) cannot both succeed. The DB's nullable
    // googleEventId unique index does not constrain MANUAL slots (NULLs are
    // distinct in Postgres), so we rely on SERIALIZABLE isolation: the
    // re-check + insert pair conflicts on overlapping writes and one tx aborts.
    let meeting;
    try {
      meeting = await prisma.$transaction(
        async (tx) => {
          // Re-check availability inside the tx with a full INTERVAL overlap test
          // (existing.start < req.end && existing.end > req.start) so covering,
          // partial, and contained blocks all reject the booking.
          const existingBlock = await tx.availabilitySlot.findFirst({
            where: {
              supplierId,
              date: dateObj,
              isBlocked: true,
              startTime: { lt: endTime },
              endTime: { gt: startTime },
            },
          });

          if (existingBlock) {
            throw new Error(SLOT_TAKEN);
          }

          // Block the slot to prevent double-booking. Created inside the tx so
          // it either commits atomically with the meeting or not at all.
          await tx.availabilitySlot.create({
            data: {
              supplierId,
              date: dateObj,
              startTime,
              endTime,
              isBlocked: true,
              source: "MANUAL",
            },
          });

          const newMeeting = await tx.meeting.create({
            data: {
              customerId: session.id,
              supplierId,
              requestedDate: dateObj,
              startTime,
              endTime,
              status: MeetingStatus.PENDING,
              meetingType: validMeetingType,
              customerNotes: notes ?? null,
              ...(referredBySupplierId ? { referredBySupplierId } : {}),
            },
            include: {
              supplier: {
                select: { name: true, slug: true },
              },
              customer: {
                select: { name: true, phone: true },
              },
            },
          });

          // Notify supplier
          await tx.notification.create({
            data: {
              supplierId,
              type: "MEETING_REQUEST",
              titleHe: "בקשת פגישה חדשה",
              bodyHe: `${session.name} ביקש פגישה ב־${date} בשעה ${startTime}`,
              metadata: { meetingId: newMeeting.id },
            },
          });

          return newMeeting;
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable }
      );
    } catch (txErr) {
      // Either our explicit slot-taken bail-out, a unique-constraint hit, or a
      // serialization failure from a concurrent booking → the slot is taken.
      const isSlotTaken =
        (txErr instanceof Error && txErr.message === SLOT_TAKEN) ||
        (txErr instanceof Prisma.PrismaClientKnownRequestError &&
          (txErr.code === "P2002" || // unique constraint
            txErr.code === "P2034")); // transaction conflict / deadlock
      if (isSlotTaken) {
        return NextResponse.json(
          { success: false, error: "הזמן המבוקש כבר תפוס" },
          { status: 409 }
        );
      }
      throw txErr;
    }

    await invalidateAvailabilityCache(supplierId);

    // Track this connection as a referral (lead) so we can follow it up. Non-fatal.
    try {
      await createOrUpdateReferral({
        customerId: session.id,
        customerName: session.name,
        supplierId,
        channel: ReferralChannel.IN_APP,
        meetingId: meeting.id,
      });
    } catch (refErr) {
      console.error("[referral] in-app create failed (non-fatal):", refErr);
    }

    logEventAsync({
      type: ActivityType.MEETING_REQUESTED,
      actorType: "customer",
      actorId: session.id,
      customerId: session.id,
      supplierId,
      targetType: "meeting",
      targetId: meeting.id,
      payload: {
        date,
        startTime,
        endTime,
        meetingType: validMeetingType,
        referredBySupplierId,
        refCode,
        notes: notes ?? null,
      },
      meta: requestMeta(request),
    });

    return NextResponse.json({ success: true, data: meeting }, { status: 201 });
  } catch (err) {
    console.error("[POST /api/meetings]", err);
    return NextResponse.json(
      { success: false, error: "שגיאה פנימית" },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    const { session, error } = requireCustomerSession(request);
    if (error) return error;

    const { searchParams } = request.nextUrl;
    const statusParam = searchParams.get("status");
    const validStatuses = ["PENDING", "CONFIRMED", "REJECTED", "CANCELLED", "COMPLETED"];
    const statusFilter =
      statusParam && validStatuses.includes(statusParam)
        ? { status: statusParam as MeetingStatus }
        : {};

    const meetings = await prisma.meeting.findMany({
      where: {
        customerId: session.id,
        ...statusFilter,
      },
      orderBy: { requestedDate: "desc" },
      include: {
        supplier: {
          select: {
            id: true,
            slug: true,
            name: true,
            category: true,
            city: true,
            meetingAddress: true,
            photos: {
              where: { type: "PROFILE", ...PUBLIC_PHOTO_WHERE },
              take: 1,
            },
          },
        },
        review: { select: { id: true, rating: true } },
      },
    });

    // The customer never receives the supplier's phone or email: after the
    // supplier confirms, it is the supplier who gets the customer's details and
    // makes contact. Only a legacy in-person meeting still shows where to meet.
    const data = meetings.map((m) => {
      const { meetingAddress, ...publicSupplier } = m.supplier;
      const revealed = m.status === "CONFIRMED" || m.status === "COMPLETED";
      const address = revealed && m.meetingType === "IN_PERSON" ? meetingAddress : null;
      return { ...m, supplier: { ...publicSupplier, meetingAddress: address } };
    });

    return NextResponse.json({ success: true, data });
  } catch (err) {
    console.error("[GET /api/meetings]", err);
    return NextResponse.json(
      { success: false, error: "שגיאה פנימית" },
      { status: 500 }
    );
  }
}
