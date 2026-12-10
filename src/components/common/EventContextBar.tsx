"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, MapPin, Pencil, Check } from "lucide-react";
import {
  EVENT_CONTEXT_CHANGED,
  getEventContext,
  setEventContext,
  type EventContext,
} from "@/lib/event-context";
import CalendarPicker from "@/components/common/CalendarPicker";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { cn, parseIsoDate, toIsoDate } from "@/lib/utils";
import { REGIONS } from "@/lib/regions";

function formatEventDate(date: string): string {
  if (!date) return "לא נבחר תאריך";
  const [y, m, d] = date.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString("he-IL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const HIDDEN_PREFIXES = ["/start", "/supplier", "/admin", "/for-suppliers"];

const REGION_LABEL: Record<string, string> = Object.fromEntries(
  REGIONS.map((r) => [r.id, r.label])
);

export default function EventContextBar() {
  const pathname = usePathname();
  const router = useRouter();
  const [ctx, setCtx] = useState<EventContext | null>(null);
  const [editing, setEditing] = useState(false);
  const [draftDate, setDraftDate] = useState("");
  const [draftAreas, setDraftAreas] = useState<string[]>([]);

  const refresh = useCallback(() => {
    setCtx(getEventContext());
  }, []);

  useEffect(() => {
    refresh();
    const onChange = () => refresh();
    window.addEventListener(EVENT_CONTEXT_CHANGED, onChange);
    return () => window.removeEventListener(EVENT_CONTEXT_CHANGED, onChange);
  }, [refresh]);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((json) => {
        if (json.success && json.user) {
          const date = json.user.weddingDate?.split("T")[0] ?? "";
          const areas = json.user.weddingArea
            ? json.user.weddingArea.split(",").map((a: string) => a.trim()).filter(Boolean)
            : [];
          const stored = getEventContext();
          if (!stored && (date || areas.length > 0)) {
            setEventContext({ date, areas });
          }
        }
      })
      .catch(() => {});
  }, []);

  if (HIDDEN_PREFIXES.some((p) => pathname.startsWith(p))) return null;
  if (!ctx?.date && (!ctx?.areas || ctx.areas.length === 0)) return null;

  const openEdit = () => {
    setDraftDate(ctx?.date ?? "");
    setDraftAreas(ctx?.areas ?? []);
    setEditing(true);
  };

  const toggleArea = (area: string) => {
    setDraftAreas((prev) =>
      prev.includes(area) ? prev.filter((a) => a !== area) : [...prev, area]
    );
  };

  const applyChanges = async () => {
    const next: EventContext = {
      date: draftDate,
      areas: draftAreas,
      eventType: ctx?.eventType,
    };
    setEventContext(next);
    setEditing(false);

    try {
      await fetch("/api/users/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          weddingDate: draftDate || undefined,
          weddingArea: draftAreas.length > 0 ? draftAreas.join(",") : undefined,
        }),
      });
    } catch {
      /* best-effort */
    }

    if (pathname.startsWith("/search")) {
      const params = new URLSearchParams();
      if (draftDate) params.set("date", draftDate);
      if (draftAreas.length > 0) params.set("areas", draftAreas.join(","));
      router.push(`/search?${params.toString()}`);
    } else {
      router.refresh();
    }
  };

  return (
    <>
      <div
        className={cn(
          "z-30 border-b border-border bg-surface/90 backdrop-blur-md",
          // On search the filter bar is the sticky one; two stacked sticky bars cover each other.
          pathname.startsWith("/search") ? "relative" : "sticky top-0 sm:top-16"
        )}
      >
        <div className="mx-auto flex max-w-7xl items-center gap-2 px-4 py-1.5 text-sm sm:px-6">
          <span className="hidden shrink-0 text-xs font-semibold text-text-muted sm:inline">האירוע שלכם</span>
          <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-2 overflow-x-auto">
            <span className="tnum inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1 font-medium text-text-main">
              <CalendarDays className="h-3.5 w-3.5 text-primary-strong" />
              {formatEventDate(ctx.date)}
            </span>
            {ctx.areas.length > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-border bg-white px-3 py-1 font-medium text-text-main">
                <MapPin className="h-3.5 w-3.5 text-primary-strong" />
                {ctx.areas.map((a) => REGION_LABEL[a] ?? a).join(" · ")}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={openEdit}
            className="inline-flex h-11 shrink-0 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-primary-strong hover:bg-primary-wash hover:text-primary-dark"
          >
            <Pencil className="h-3.5 w-3.5" />
            ערכו
          </button>
        </div>
      </div>

      <Modal open={editing} onClose={() => setEditing(false)} title="פרטי האירוע">
          <div className="space-y-5 pb-2">

            <div className="space-y-1.5">
              <label className="text-sm font-semibold text-text-main">תאריך</label>
              <div className="rounded-2xl bg-surface p-3">
                <CalendarPicker
                  key={draftDate || "empty"}
                  selectedDate={draftDate ? parseIsoDate(draftDate) : null}
                  onDaySelect={(date) => setDraftDate(toIsoDate(date))}
                  minDate={new Date()}
                />
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-sm font-semibold text-text-main">אזור</label>
              <div className="flex flex-wrap gap-2">
                {REGIONS.map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={draftAreas.includes(id)}
                    onClick={() => toggleArea(id)}
                    className={cn(
                      "inline-flex min-h-11 items-center rounded-full border px-4 text-sm font-semibold",
                      draftAreas.includes(id)
                        ? "border-primary-strong bg-primary-strong text-white"
                        : "border-border-strong/70 bg-white text-text-main hover:border-primary-strong/60 hover:bg-primary-wash"
                    )}
                  >
                    {draftAreas.includes(id) && <Check className="me-1.5 h-3.5 w-3.5" strokeWidth={3} />}
                    {label}
                  </button>
                ))}
              </div>
            </div>

            <Button type="button" onClick={applyChanges} fullWidth size="lg">
              עדכנו והמשיכו
            </Button>
          </div>
      </Modal>
    </>
  );
}
