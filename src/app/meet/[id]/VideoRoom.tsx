"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { ArrowRight, Video } from "lucide-react";

interface Props {
  roomName: string;
  displayName: string;
  backHref: string;
  title: string;
  subtitle: string;
}

type JitsiApi = { dispose: () => void };
type JitsiCtor = new (domain: string, options: Record<string, unknown>) => JitsiApi;

const JITSI_DOMAIN = "meet.jit.si";

/** Embeds a Jitsi Meet room for a confirmed video intro meeting. */
export default function VideoRoom({ roomName, displayName, backHref, title, subtitle }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let api: JitsiApi | null = null;
    const mount = () => {
      const Ctor = (window as unknown as { JitsiMeetExternalAPI?: JitsiCtor }).JitsiMeetExternalAPI;
      if (!Ctor || !containerRef.current) {
        setFailed(true);
        return;
      }
      api = new Ctor(JITSI_DOMAIN, {
        roomName,
        parentNode: containerRef.current,
        width: "100%",
        height: "100%",
        lang: "he",
        userInfo: { displayName },
        configOverwrite: {
          prejoinPageEnabled: true,
          disableDeepLinking: true,
          defaultLanguage: "he",
        },
        interfaceConfigOverwrite: {
          SHOW_JITSI_WATERMARK: false,
          MOBILE_APP_PROMO: false,
        },
      });
    };

    const existing = document.querySelector<HTMLScriptElement>(`script[src="https://${JITSI_DOMAIN}/external_api.js"]`);
    if (existing) {
      mount();
    } else {
      const script = document.createElement("script");
      script.src = `https://${JITSI_DOMAIN}/external_api.js`;
      script.async = true;
      script.onload = mount;
      script.onerror = () => setFailed(true);
      document.body.appendChild(script);
    }
    return () => {
      api?.dispose();
    };
  }, [roomName, displayName]);

  return (
    <div className="relative flex h-dvh flex-col bg-ink text-white">
      <header className="flex items-center justify-between gap-3 border-b border-white/10 bg-ink px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span
            aria-hidden
            className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-primary/20 text-primary"
          >
            <Video className="h-[18px] w-[18px]" />
          </span>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold leading-tight">{title}</h1>
            <p className="tnum truncate text-xs text-white/60">{subtitle}</p>
          </div>
        </div>
        <Link
          href={backHref}
          className="pressable flex h-11 flex-shrink-0 items-center gap-1.5 rounded-full border border-white/20 px-4 text-sm font-semibold text-white hover:border-white/50"
        >
          <ArrowRight className="h-4 w-4" />
          חזרה
        </Link>
      </header>
      <div ref={containerRef} className="min-h-0 flex-1 bg-ink-soft" />
      {failed && (
        <div
          role="alert"
          className="absolute inset-x-0 bottom-0 top-16 flex flex-col items-center justify-center gap-4 p-6 text-center"
        >
          <p className="max-w-xs leading-relaxed text-white/85">
            לא ניתן לטעון את חדר הוידאו. בדקו את החיבור לאינטרנט ונסו לרענן.
          </p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-8 font-bold text-ink hover:bg-primary-light"
          >
            רעננו את הדף
          </button>
        </div>
      )}
    </div>
  );
}
