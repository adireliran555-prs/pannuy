import type { Metadata } from "next";
import LegalPageShell from "@/components/legal/LegalPageShell";
import { BRAND_NAME, SUPPORT_EMAIL } from "@/lib/branding";

export const metadata: Metadata = {
  title: "יצירת קשר",
  description: `יצירת קשר עם ${BRAND_NAME} — לקוחות, ספקים ותמיכה טכנית.`,
};

export default function ContactPage() {
  return (
    <LegalPageShell title="יצירת קשר" updated="יוני 2026">
      <p>
        נשמח לעזור בכל שאלה על {BRAND_NAME}: חיפוש ספקים, הצטרפות כספק, או
        בעיות טכניות.
      </p>
      <div className="border-y border-border-strong py-6">
        <p className="text-sm text-text-muted">דוא״ל</p>
        <a
          href={`mailto:${SUPPORT_EMAIL}`}
          dir="ltr"
          className="font-display mt-1 inline-flex min-h-11 items-center break-all text-2xl font-bold text-primary-strong hover:text-primary-dark sm:text-3xl"
        >
          {SUPPORT_EMAIL}
        </a>
      </div>
      <p className="text-sm text-text-muted">
        זמן מענה משוער: עד 2 ימי עסקים.
      </p>
    </LegalPageShell>
  );
}
