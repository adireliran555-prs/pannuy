import Link from "next/link";
import { ArrowRight } from "lucide-react";
import TopEventsLogo from "@/components/common/TopEventsLogo";
import SiteFooter from "@/components/common/SiteFooter";
import { BRAND_NAME } from "@/lib/branding";

export default function LegalPageShell({
  title,
  updated,
  children,
}: {
  title: string;
  updated: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-surface/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-3xl items-center justify-between gap-4 px-5 sm:px-6">
          <TopEventsLogo href="/" size="sm" />
          <Link
            href="/"
            className="pressable group -me-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-primary-strong hover:bg-primary-wash hover:text-primary-dark"
          >
            <ArrowRight className="h-4 w-4 transition-[translate] duration-200 group-hover:translate-x-0.5" />
            חזרה לדף הבית
          </Link>
        </div>
      </header>

      <main className="mx-auto w-full max-w-3xl flex-1 px-5 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-16">
        <div className="rise border-b border-border-strong pb-8">
          <h1 className="text-4xl font-bold leading-[1.1] text-text-main sm:text-5xl">{title}</h1>
          <p className="tnum mt-4 text-sm text-text-muted">
            <span dir="ltr">{BRAND_NAME}</span> · עודכן לאחרונה: {updated}
          </p>
        </div>

        {/* Reading measure and rhythm are set here so page bodies stay untouched. */}
        <article
          className={[
            "rise mt-10 max-w-[68ch] space-y-10 text-[1.0625rem] leading-[1.85] text-text-main",
            "[&_h2]:text-2xl [&_h2]:font-bold [&_h2]:leading-snug [&_h2]:text-text-main",
            "[&_h3]:text-lg [&_h3]:font-bold",
            "[&_section]:space-y-4",
            "[&_ul.list-disc]:pe-0 [&_ul.list-disc]:ps-6 [&_ul.list-disc]:marker:text-primary-strong",
            "[&_ol]:ps-6 [&_ol]:marker:text-primary-strong",
            "[&_strong]:font-semibold",
            "[&_a]:underline [&_a]:decoration-primary/60 [&_a]:underline-offset-4 hover:[&_a]:decoration-primary-strong",
          ].join(" ")}
          style={{ "--i": 1 } as React.CSSProperties}
        >
          {children}
        </article>
      </main>

      <SiteFooter />
    </div>
  );
}
