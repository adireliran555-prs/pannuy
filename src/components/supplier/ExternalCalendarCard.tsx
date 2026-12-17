"use client";

import { useState } from "react";
import { Smartphone, RefreshCw, CheckCircle, Link2 } from "lucide-react";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import { cn } from "@/lib/utils";

type Provider = "ICLOUD" | "OUTLOOK";

const PROVIDER_LABEL: Record<Provider, string> = {
  ICLOUD: "iPhone (iCloud)",
  OUTLOOK: "Outlook",
};

const INSTRUCTIONS: Record<Provider, string[]> = {
  ICLOUD: [
    "פתחו את אפליקציית לוח השנה באייפון ולחצו על \"לוחות שנה\" בתחתית.",
    "לחצו על ⓘ ליד היומן שבו אתם מסמנים אירועים.",
    "הפעילו \"לוח שנה ציבורי\" ולחצו \"שתף קישור…\" → \"העתק\".",
    "הדביקו את הקישור (מתחיל ב־webcal://) בשדה למטה.",
  ],
  OUTLOOK: [
    "היכנסו ל־Outlook באינטרנט → הגדרות → לוח שנה → לוחות שנה משותפים.",
    "תחת \"פרסם לוח שנה\" בחרו את היומן והרשאת \"יכול להציג את כל הפרטים\" ולחצו \"פרסם\".",
    "העתיקו את קישור ה־ICS (לא ה־HTML).",
    "הדביקו את הקישור בשדה למטה.",
  ],
};

interface Props {
  initialProvider?: Provider | null;
  initialUrl?: string | null;
  initialSyncedAt?: string | null;
  onSynced?: () => void;
  /** Rendered inside the unified calendar card: the parent owns the frame,
   *  the heading and the choice of provider. */
  embedded?: boolean;
  onConnectionChange?: (connected: boolean, provider: Provider) => void;
}

function formatSynced(iso: string | null | undefined): string | null {
  if (!iso) return null;
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return null;
  return d.toLocaleString("he-IL", { dateStyle: "short", timeStyle: "short" });
}

export default function ExternalCalendarCard({
  initialProvider,
  initialUrl,
  initialSyncedAt,
  onSynced,
  embedded = false,
  onConnectionChange,
}: Props) {
  const [ownProvider, setProvider] = useState<Provider>(initialProvider ?? "ICLOUD");
  // Embedded: the parent's chooser decides the provider.
  const provider = embedded ? (initialProvider ?? "ICLOUD") : ownProvider;
  const [url, setUrl] = useState(initialUrl ?? "");
  const [connected, setConnected] = useState(!!initialUrl);
  const [syncedAt, setSyncedAt] = useState<string | null>(initialSyncedAt ?? null);
  const [busy, setBusy] = useState<"save" | "sync" | "disconnect" | null>(null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [showHelp, setShowHelp] = useState(!initialUrl);

  const save = async () => {
    setBusy("save");
    setMsg(null);
    try {
      const res = await fetch("/api/supplier/calendar/external", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url, provider }),
      });
      const j = await res.json();
      if (res.ok && j.success) {
        setConnected(true);
        setShowHelp(false);
        setSyncedAt(new Date().toISOString());
        setMsg({ ok: true, text: `היומן חובר וסונכרן (${j.data?.synced ?? 0} אירועים)` });
        onSynced?.();
        onConnectionChange?.(true, provider);
      } else {
        setMsg({ ok: false, text: j.error ?? "החיבור נכשל" });
      }
    } catch {
      setMsg({ ok: false, text: "שגיאת רשת, נסו שוב" });
    } finally {
      setBusy(null);
    }
  };

  const sync = async () => {
    setBusy("sync");
    setMsg(null);
    try {
      const res = await fetch("/api/supplier/calendar/external/sync", { method: "POST" });
      const j = await res.json();
      if (res.ok && j.success) {
        setSyncedAt(new Date().toISOString());
        setMsg({ ok: true, text: `סונכרן (${j.data?.synced ?? 0} אירועים)` });
        onSynced?.();
      } else {
        setMsg({ ok: false, text: j.error ?? "הסנכרון נכשל" });
      }
    } catch {
      setMsg({ ok: false, text: "שגיאת רשת, נסו שוב" });
    } finally {
      setBusy(null);
    }
  };

  const disconnect = async () => {
    setBusy("disconnect");
    setMsg(null);
    try {
      const res = await fetch("/api/supplier/calendar/external", { method: "DELETE" });
      const j = await res.json();
      if (res.ok && j.success) {
        setConnected(false);
        setUrl("");
        setSyncedAt(null);
        setShowHelp(true);
        setMsg({ ok: true, text: "היומן נותק והחסימות שלו הוסרו" });
        onSynced?.();
        onConnectionChange?.(false, provider);
      } else {
        setMsg({ ok: false, text: j.error ?? "הניתוק נכשל" });
      }
    } catch {
      setMsg({ ok: false, text: "שגיאת רשת, נסו שוב" });
    } finally {
      setBusy(null);
    }
  };

  const synced = formatSynced(syncedAt);

  return (
    <div
      className={cn(
        "space-y-4",
        connected
          ? "rounded-2xl border border-success/20 bg-success-light p-5"
          : !embedded && "rounded-2xl border border-border bg-white p-5"
      )}
    >
      {(connected || !embedded) && (
      <div className="flex items-start gap-3">
        <div
          className={cn(
            "w-11 h-11 rounded-xl flex items-center justify-center shrink-0",
            connected ? "bg-white" : "bg-primary-wash"
          )}
        >
          {connected ? (
            <CheckCircle className="h-5 w-5 text-success" />
          ) : (
            <Smartphone className="h-5 w-5 text-primary-strong" />
          )}
        </div>
        <div className="flex-1 min-w-0">
          <h2 className="text-lg font-bold text-text-main">
            {connected ? `מחובר ליומן ${PROVIDER_LABEL[provider]}` : "יומן iPhone (iCloud) או Outlook"}
          </h2>
          <p className="text-text-muted text-sm mt-0.5 leading-relaxed">
            {connected
              ? "אירועים ביומן נמשכים לאתר וחוסמים את התאריכים. העדכון אוטומטי פעם ביום, או מיידי בלחיצה על סנכרון."
              : "משתמשים ביומן של האייפון או ב־Outlook? הדביקו קישור שיתוף ציבורי ונחסום אוטומטית את התאריכים התפוסים."}
          </p>
          {synced && (
            <p className="text-xs text-text-muted mt-1">סונכרן לאחרונה: {synced}</p>
          )}
        </div>
      </div>
      )}

      {!connected && !embedded && (
        <div className="grid grid-cols-2 gap-2">
          {(["ICLOUD", "OUTLOOK"] as Provider[]).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setProvider(p)}
              aria-pressed={provider === p}
              className={cn(
                "h-11 rounded-full border px-3 text-sm font-semibold",
                provider === p
                  ? "border-primary-strong bg-primary-wash text-primary-dark"
                  : "border-border text-text-muted hover:bg-surface"
              )}
            >
              {PROVIDER_LABEL[p]}
            </button>
          ))}
        </div>
      )}

      {showHelp && (
        <ol className="list-decimal space-y-1.5 rounded-xl bg-surface p-4 ps-9 text-sm leading-relaxed text-text-main marker:font-semibold marker:text-primary-strong">
          {INSTRUCTIONS[provider].map((step, i) => (
            <li key={i}>{step}</li>
          ))}
        </ol>
      )}

      {!connected && (
        <Input
          ltr
          type="url"
          inputMode="url"
          autoComplete="off"
          placeholder="webcal://… או https://…"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
        />
      )}

      <div className="flex flex-col sm:flex-row gap-2">
        {connected ? (
          <>
            <Button
              type="button"
              onClick={sync}
              isLoading={busy === "sync"}
              fullWidth
              className="bg-success shadow-none hover:bg-[#27593F] hover:shadow-none"
            >
              <RefreshCw className={cn("h-4 w-4", busy === "sync" && "animate-spin")} />
              סנכרנו עכשיו
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={disconnect}
              isLoading={busy === "disconnect"}
              className="sm:shrink-0"
            >
              נתקו יומן
            </Button>
          </>
        ) : (
          <Button type="button" onClick={save} isLoading={busy === "save"} disabled={!url.trim()} fullWidth>
            <Link2 className="h-4 w-4" />
            חברו וסנכרנו
          </Button>
        )}
      </div>

      {connected && (
        <button
          type="button"
          onClick={() => setShowHelp((v) => !v)}
          className="flex min-h-11 items-center text-sm text-primary-strong underline"
        >
          {showHelp ? "הסתירו הוראות" : "איך משנים את היומן המשותף?"}
        </button>
      )}

      <p className="text-xs text-text-muted leading-relaxed">
        החיבור הזה רק קורא את היומן: אירועים שבו חוסמים תאריכים באתר. כדי שהפגישות שנקבעות באתר יופיעו ביומן שלכם, הירשמו ליומן הפגישות שבהמשך העמוד.
      </p>

      {msg && (
        <p role={msg.ok ? "status" : "alert"} className={cn("text-sm font-semibold", msg.ok ? "text-success" : "text-danger")}>{msg.text}</p>
      )}
    </div>
  );
}
