import Link from "next/link";
import TopEventsLogo from "@/components/common/TopEventsLogo";

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col bg-surface px-6 py-8">
      <TopEventsLogo size="md" href="/" />
      <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center pb-16">
        <p
          aria-hidden
          className="rise font-display tnum text-8xl font-medium leading-none text-primary-strong sm:text-9xl"
        >
          404
        </p>
        <h1
          className="rise mt-6 text-3xl font-bold text-text-main sm:text-4xl"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          הדף לא נמצא
        </h1>
        <p
          className="rise mt-3 leading-relaxed text-text-muted"
          style={{ "--i": 2 } as React.CSSProperties}
        >
          הקישור שחיפשתם אינו קיים או הוסר. אפשר לחזור לחיפוש ספקים.
        </p>
        <div
          className="rise mt-8 flex flex-col gap-3 sm:flex-row"
          style={{ "--i": 3 } as React.CSSProperties}
        >
          <Link
            href="/search"
            className="pressable inline-flex h-12 items-center justify-center rounded-full bg-primary-strong px-8 font-semibold text-white hover:bg-primary-dark"
          >
            חפשו ספקים
          </Link>
          <Link
            href="/"
            className="pressable inline-flex h-12 items-center justify-center rounded-full border border-border-strong bg-white px-8 font-semibold text-primary-strong hover:bg-primary-wash"
          >
            לדף הבית
          </Link>
        </div>
      </div>
    </div>
  );
}
