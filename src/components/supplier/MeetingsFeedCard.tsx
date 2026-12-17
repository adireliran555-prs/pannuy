"use client";

import { useEffect, useState } from "react";
import { CalendarPlus, Copy, Check, AlertTriangle } from "lucide-react";
import Button from "@/components/ui/Button";
import { BRAND_NAME } from "@/lib/branding";

const LINK_CLASS =
  "flex min-h-12 w-full items-center justify-center gap-2 rounded-full px-4 text-center text-sm font-semibold leading-tight";

/**
 * Outgoing side of the iPhone / Outlook connection. Those calendars can't be
 * written to directly, so the supplier subscribes once to a private feed of
 * their confirmed meetings and the calendar app pulls it on its own schedule.
 */
export default function MeetingsFeedCard() {
  const [url, setUrl] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetting, setResetting] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    fetch("/api/supplier/calendar/feed")
      .then((r) => r.json())
      .then((j) => {
        if (j.success && j.data?.url) setUrl(j.data.url);
        else setFailed(true);
      })
      .catch(() => setFailed(true));
  }, []);

  const copy = async () => {
    if (!url) return;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setMsg({ ok: false, text: "ההעתקה נכשלה. סמנו את הקישור והעתיקו ידנית." });
    }
  };

  const reset = async () => {
    setResetting(true);
    setMsg(null);
    try {
      const res = await fetch("/api/supplier/calendar/feed", { method: "POST" });
      const j = await res.json();
      if (res.ok && j.success && j.data?.url) {
        setUrl(j.data.url);
        setConfirmReset(false);
        setMsg({ ok: true, text: "הקישור הוחלף. הקישור הישן הפסיק לעבוד, הוסיפו את החדש ליומן." });
      } else {
        setMsg({ ok: false, text: j.error ?? "ההחלפה נכשלה, נסו שוב" });
      }
    } catch {
      setMsg({ ok: false, text: "שגיאת רשת, נסו שוב" });
    } finally {
      setResetting(false);
    }
  };

  if (failed) return null;

  const webcalUrl = url?.replace(/^https?:\/\//, "webcal://");
  const outlookUrl = url
    ? `https://outlook.live.com/calendar/0/addfromweb?url=${encodeURIComponent(url)}&name=${encodeURIComponent(BRAND_NAME)}`
    : undefined;

  return (
    <div className="space-y-4 rounded-2xl border border-border bg-white p-5 sm:p-6" aria-busy={!url}>
      <div className="flex items-start gap-3">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary-wash">
          <CalendarPlus className="h-5 w-5 text-primary-strong" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-lg font-bold text-text-main">הפגישות מהאתר, ביומן שלכם</h2>
          <p className="mt-0.5 text-sm leading-relaxed text-text-muted">
            ל־iPhone ול־Outlook: הירשמו פעם אחת ליומן הפגישות שלכם, וכל פגישה שתאשרו באתר תופיע ביומן
            אוטומטית, עם שם הלקוח, הטלפון ותזכורת חצי שעה לפני.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        <a
          href={webcalUrl}
          aria-disabled={!url}
          className={`${LINK_CLASS} bg-primary-strong text-white hover:bg-primary-dark ${url ? "" : "pointer-events-none opacity-50"}`}
        >
          הוסיפו ליומן ב־iPhone
        </a>
        <a
          href={outlookUrl}
          target="_blank"
          rel="noopener noreferrer"
          aria-disabled={!url}
          className={`${LINK_CLASS} border border-border-strong bg-white text-primary-strong hover:bg-primary-wash ${url ? "" : "pointer-events-none opacity-50"}`}
        >
          הוסיפו ליומן ב־Outlook
        </a>
      </div>

      <div className="flex items-start gap-2.5 rounded-xl bg-warning-light p-4 text-warning">
        <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
        <div className="space-y-1 text-sm leading-relaxed">
          <p className="font-bold">שימו לב: העדכון ביומן אינו מיידי</p>
          <p>
            את קצב הרענון קובעים Apple ו־Microsoft ולא אנחנו. ב־iPhone פגישה חדשה מופיעה בדרך כלל בתוך
            כשעה, וב־Outlook זה יכול לקחת כמה שעות ועד יממה.
          </p>
          <p>
            הפגישה תמיד מופיעה מיד בעמוד &quot;פגישות&quot; באתר. צריכים אותה ביומן עכשיו? לחצו שם על
            &quot;הוסיפו ליומן&quot; בפגישה עצמה.
          </p>
        </div>
      </div>

      <div className="space-y-2">
        <p className="text-xs leading-relaxed text-text-muted">
          יומן אחר, או Outlook של העבודה? העתיקו את הקישור והוסיפו אותו ביומן שלכם כ&quot;הרשמה ליומן
          מהאינטרנט&quot;.
        </p>
        <div className="flex items-center gap-2">
          <p
            dir="ltr"
            className="min-w-0 flex-1 truncate rounded-xl border border-border bg-surface px-3 py-2.5 text-start text-xs text-text-muted"
          >
            {url ?? "…"}
          </p>
          <Button type="button" variant="secondary" size="sm" onClick={copy} disabled={!url} className="shrink-0">
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "הועתק" : "העתיקו"}
          </Button>
        </div>
      </div>

      <div className="space-y-2 border-t border-border pt-3">
        <p className="text-xs leading-relaxed text-text-muted">
          הקישור אישי ומציג את פרטי הלקוחות שלכם, אל תשתפו אותו. אם הוא הגיע למישהו אחר, החליפו אותו:
          הקישור הישן יפסיק לעבוד ותצטרכו להוסיף את החדש ליומן.
        </p>
        {confirmReset ? (
          <div className="flex flex-col gap-2 sm:flex-row">
            <Button type="button" variant="danger" size="sm" onClick={reset} isLoading={resetting}>
              כן, החליפו קישור
            </Button>
            <Button type="button" variant="secondary" size="sm" onClick={() => setConfirmReset(false)} disabled={resetting}>
              ביטול
            </Button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => { setMsg(null); setConfirmReset(true); }}
            disabled={!url}
            className="flex min-h-11 items-center text-sm font-semibold text-primary-strong underline underline-offset-2 disabled:opacity-50"
          >
            החליפו קישור
          </button>
        )}
      </div>

      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={`text-sm font-semibold ${msg.ok ? "text-success" : "text-danger"}`}>
          {msg.text}
        </p>
      )}
    </div>
  );
}
