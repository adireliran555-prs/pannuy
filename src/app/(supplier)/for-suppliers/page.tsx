import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Check, ChevronDown } from "lucide-react";
import SiteFooter from "@/components/common/SiteFooter";
import { BRAND_NAME } from "@/lib/branding";

export const metadata: Metadata = {
  title: "הצטרפו כספקים",
  description: `הצטרפות חינם, לידים איכותיים ולוח שנה חכם. ${BRAND_NAME} לספקי אירועים בישראל.`,
  alternates: { canonical: "/for-suppliers" },
};

const FAQS = [
  {
    q: `האם ההצטרפות ל־${BRAND_NAME} כרוכה בתשלום?`,
    a: `לא! ההצטרפות ל־${BRAND_NAME} חינמית לחלוטין. אין תשלום חודשי ואין עמלת רישום. אנחנו גובים עמלה רק על עבודות שאתם סוגרים בפועל דרך הפלטפורמה. אם לא סגרתם, לא שילמתם.`,
  },
  {
    q: "אפשר להרוויח על הפניה של ספקים נוספים?",
    a: "בהחלט. כשאתם מפנים אלינו ספקים נוספים, אתם מרוויחים עמלה על העבודות שהם סוגרים. ככל שהקהילה גדלה, כך גדלה ההכנסה שלכם.",
  },
  {
    q: "כמה זמן לוקח להקים פרופיל?",
    a: "פחות מ־15 דקות. מלאו פרטים בסיסיים, העלו תמונות מתיק העבודות שלכם והגדירו חבילות ומחירים. אחרי אימות קצר תהיו פעילים!",
  },
  {
    q: "איך מנהלים את הזמינות?",
    a: `ניתן לסנכרן אוטומטית עם Google Calendar שלכם, או לנהל ידנית ישירות בפלטפורמה. כשיש לכם אירוע ביומן, ${BRAND_NAME} תסמן את היום כחסום אוטומטית.`,
  },
  {
    q: "מה קורה כשזוג מבקש פגישה?",
    a: "תקבלו התראה מיידית, אשרו או דחו תוך שניות, ושוחחו עם הלקוח ישירות דרך הפלטפורמה. ללא מתווכים.",
  },
];

const FACTS = [
  { label: "הצטרפות חינם", sub: "בלי תשלום חודשי ובלי עמלת רישום" },
  { label: "עמלה רק על הצלחה", sub: "אתם משלמים רק על עבודות שנסגרו דרך הפלטפורמה" },
  { label: "מרוויחים על הפניות", sub: "קבלו עמלה על ספקים שאתם מפנים אלינו" },
];

const BENEFITS = [
  {
    title: "לוח שנה חכם",
    desc: "סנכרון Google Calendar, ניהול זמינות בזמן אמת. לקוחות רואים רק תאריכים שבהם אתם פנויים.",
  },
  {
    title: "לידים איכותיים",
    desc: "לקוחות מוכנים לרכישה, ללא בזבוז זמן. כל פנייה מגיעה עם פרטי האירוע והתאריך.",
  },
  {
    title: "ניהול עסקי",
    desc: "כלים לניהול פגישות ואנליטיקה. ראו כמה לקוחות צפו בפרופיל ומאיפה מגיעות הפניות.",
  },
];

const STEPS = [
  {
    title: "צרו פרופיל",
    desc: "מלאו פרטים בסיסיים, הוסיפו תמונות מתיק העבודות שלכם, והגדירו חבילות ומחירים.",
    time: "15 דקות",
  },
  {
    title: "חברו לוח שנה",
    desc: `סנכרנו את Google Calendar שלכם. כשאתם תפוסים, ${BRAND_NAME} תסמן תאריכים חסומים אוטומטית.`,
    time: "2 דקות",
  },
  {
    title: "קבלו פניות",
    desc: "לקוחות פונים אליכם ישירות. אשרו פגישות ונהלו הכול מהפאנל שלכם.",
    time: "מתמשך",
  },
];

const TRUST = [
  {
    title: "ספקים מאומתים בלבד",
    text: "כל ספק עובר אימות לפני שהוא עולה לפלטפורמה. הלקוחות יודעים שהם פונים למקצוענים אמיתיים.",
  },
  {
    title: "זמינות אמיתית",
    text: "הלקוחות רואים מראש מתי אתם פנויים, כך שמגיעות אליכם רק פניות שמתאימות לתאריך שלכם.",
  },
];

const joinButton =
  "pressable inline-flex h-14 items-center justify-center gap-2 rounded-full bg-primary-strong px-9 text-lg font-bold text-white shadow-[0_1px_0_rgb(255_255_255/0.18)_inset,0_10px_24px_-8px_rgb(122_86_54/0.6)] hover:bg-primary-dark";

export default function ForSuppliersPage() {
  return (
    <div className="min-h-screen">
      {/* ── Hero ── */}
      <section className="relative overflow-hidden">
        <div
          aria-hidden
          className="absolute inset-0 bg-[radial-gradient(120%_80%_at_85%_0%,#F3E4D0_0%,transparent_60%)]"
        />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-5 pb-14 pt-10 sm:px-6 sm:pt-16 lg:grid-cols-2 lg:gap-16 lg:pb-24 lg:pt-20">
          <div>
            <h1 className="rise text-[2.5rem] font-bold leading-[1.08] text-text-main sm:text-5xl lg:text-[3.25rem]">
              הציגו את האמנות שלכם{" "}
              <span className="text-primary-strong">לאלפי לקוחות</span>
            </h1>
            <p
              className="rise mt-5 max-w-lg text-base leading-relaxed text-text-muted sm:text-lg"
              style={{ "--i": 1 } as React.CSSProperties}
            >
              הצטרפו ל־{BRAND_NAME}, הפלטפורמה לספקי האירועים מהטופ של ישראל. קבלו לידים איכותיים ונהלו פגישות בקלות.
            </p>
            <div
              className="rise mt-8 flex flex-col gap-4 sm:flex-row sm:items-center"
              style={{ "--i": 2 } as React.CSSProperties}
            >
              <Link href="/supplier/join" className={joinButton + " group"}>
                הצטרפו עכשיו
                <ArrowLeft className="h-5 w-5 transition-[translate] duration-200 group-hover:-translate-x-1" />
              </Link>
              <p className="text-sm text-text-muted">הצטרפות חינם · עמלה רק על עבודה שנסגרה</p>
            </div>
          </div>

          <div
            className="rise overflow-hidden rounded-3xl bg-primary-light shadow-[var(--shadow-card-hover)]"
            style={{ "--i": 1 } as React.CSSProperties}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="https://images.unsplash.com/photo-1519741497674-611481863552?w=1200"
              alt=""
              aria-hidden="true"
              decoding="async"
              fetchPriority="high"
              className="reveal aspect-[4/3] w-full object-cover lg:aspect-[4/5]"
            />
          </div>
        </div>
      </section>

      {/* ── The three commercial facts ── */}
      <section className="border-y border-border bg-white px-5 sm:px-6">
        <dl className="mx-auto grid max-w-6xl sm:grid-cols-3">
          {FACTS.map(({ label, sub }, i) => (
            <div
              key={label}
              className={
                "py-8 sm:px-8 sm:py-12 " +
                (i > 0 ? "border-t border-border sm:border-t-0 sm:border-s" : "sm:ps-0")
              }
            >
              <dt className="font-display text-2xl font-bold text-text-main sm:text-3xl">{label}</dt>
              <dd className="mt-2 leading-relaxed text-text-muted">{sub}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* ── Benefits ── */}
      <section className="px-5 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-10 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-20">
          <div>
            <h2 className="text-3xl font-bold text-text-main sm:text-4xl">למה {BRAND_NAME}?</h2>
            <p className="mt-3 text-text-muted">כל הכלים שצריך כדי להצליח, במקום אחד</p>
          </div>
          <ul>
            {BENEFITS.map(({ title, desc }) => (
              <li
                key={title}
                className="grid gap-2 border-t border-border-strong py-6 last:border-b sm:grid-cols-[12rem_1fr] sm:gap-8 sm:py-8"
              >
                <h3 className="text-lg font-bold text-text-main">{title}</h3>
                <p className="leading-relaxed text-text-muted">{desc}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* ── How to start ── */}
      <section className="border-t border-border bg-white px-5 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold text-text-main sm:text-4xl">איך מתחילים?</h2>
          <ol className="mt-10 grid sm:mt-14 sm:grid-cols-3 sm:gap-10">
            {STEPS.map(({ title, desc, time }, i) => (
              <li
                key={title}
                className="flex gap-5 border-t border-border-strong py-6 sm:block sm:py-0 sm:pt-6"
              >
                <span className="font-display tnum block text-5xl font-medium leading-none text-primary-strong sm:text-6xl">
                  {i + 1}
                </span>
                <div className="sm:mt-6">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <h3 className="text-lg font-bold text-text-main">{title}</h3>
                    <span className="tnum rounded-full bg-primary-wash px-2.5 py-0.5 text-xs font-semibold text-primary-dark">
                      {time}
                    </span>
                  </div>
                  <p className="mt-1.5 leading-relaxed text-text-muted">{desc}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* ── A closed community ── */}
      <section className="bg-ink px-5 py-20 text-white sm:px-6 sm:py-28">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-3xl font-bold sm:text-5xl">ספקים מהטופ של ישראל</h2>
          <p className="font-display mt-5 max-w-3xl text-xl font-medium leading-relaxed text-white/80 sm:text-2xl">
            {BRAND_NAME} היא קהילה סגורה של ספקים מאומתים, לא מאגר פתוח. אנחנו מצרפים רק את הטובים בכל קטגוריה.
          </p>
          <div className="mt-12 grid gap-0 sm:grid-cols-2 sm:gap-12">
            {TRUST.map(({ title, text }) => (
              <div key={title} className="border-t border-white/15 py-6 sm:py-0 sm:pt-6">
                <h3 className="text-lg font-bold text-primary">{title}</h3>
                <p className="mt-2 leading-relaxed text-white/70">{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ── FAQ ── */}
      <section className="px-5 py-16 sm:px-6 sm:py-24">
        <div className="mx-auto grid max-w-6xl gap-8 lg:grid-cols-[minmax(0,22rem)_1fr] lg:gap-20">
          <h2 className="text-3xl font-bold text-text-main sm:text-4xl">שאלות נפוצות</h2>
          <div className="border-b border-border-strong">
            {FAQS.map(({ q, a }) => (
              <details key={q} className="group border-t border-border-strong">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-4 py-4 text-start font-semibold text-text-main hover:text-primary-strong [&::-webkit-details-marker]:hidden">
                  {q}
                  <ChevronDown className="h-5 w-5 shrink-0 text-text-muted transition-[rotate] duration-200 group-open:rotate-180" />
                </summary>
                <p className="rise max-w-2xl pb-6 leading-relaxed text-text-muted">{a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* ── Final CTA ── */}
      <section className="border-t border-border bg-white px-5 py-20 sm:px-6 sm:py-28">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-4xl font-bold text-text-main sm:text-5xl">מוכנים להתחיל?</h2>
          <p className="mt-4 text-lg text-text-muted">
            הצטרפו לקהילת הספקים שלנו וקבלו גישה ללקוחות חדשים, בלי עלות מראש
          </p>
          <Link href="/supplier/join" className={joinButton + " group mt-8"}>
            הצטרפו עכשיו
            <ArrowLeft className="h-5 w-5 transition-[translate] duration-200 group-hover:-translate-x-1" />
          </Link>
          <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-text-muted">
            {["הצטרפות חינם", "עמלה רק על עבודה שנסגרה", "ללא עלות מראש"].map((item) => (
              <li key={item} className="flex items-center gap-1.5">
                <Check className="h-4 w-4 text-success" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <SiteFooter />
    </div>
  );
}
