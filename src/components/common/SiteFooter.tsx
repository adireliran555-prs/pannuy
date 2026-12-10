import Link from "next/link";
import TopEventsLogo from "@/components/common/TopEventsLogo";
import { BRAND_NAME } from "@/lib/branding";

const linkClass = "link-draw text-white/70 hover:text-white";

export default function SiteFooter() {
  return (
    <footer className="bg-ink px-6 pb-10 pt-16 text-white">
      <div className="mx-auto max-w-6xl">
        <div className="grid grid-cols-2 gap-x-8 gap-y-10 sm:grid-cols-4">
          <div className="col-span-2">
            <TopEventsLogo size="md" onDark />
            <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/60">
              ספקי האירועים המובילים בישראל, עם זמינות אמיתית לתאריך שלכם.
            </p>
          </div>
          <nav aria-label="ללקוחות">
            <h3 className="mb-3 text-sm font-bold text-white">ללקוחות</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/search" className={linkClass}>חפשו ספקים</Link></li>
              <li><Link href="/plan" className={linkClass}>תכנון אירוע</Link></li>
              <li><Link href="/dashboard/meetings" className={linkClass}>הפגישות שלי</Link></li>
              <li><Link href="/dashboard/saved" className={linkClass}>שמורים</Link></li>
            </ul>
          </nav>
          <nav aria-label="לספקים">
            <h3 className="mb-3 text-sm font-bold text-white">לספקים</h3>
            <ul className="space-y-2.5 text-sm">
              <li><Link href="/for-suppliers" className={linkClass}>הצטרפו ל־{BRAND_NAME}</Link></li>
              <li><Link href="/supplier/dashboard" className={linkClass}>פאנל ספקים</Link></li>
              <li><Link href="/agent/join" className={linkClass}>סוכנים</Link></li>
            </ul>
          </nav>
        </div>

        <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-white/10 pt-6 text-sm text-white/50 sm:flex-row">
          <span>© {new Date().getFullYear()} {BRAND_NAME}. כל הזכויות שמורות.</span>
          <div className="flex flex-wrap justify-center gap-x-5 gap-y-2">
            <Link href="/privacy" className="hover:text-white">פרטיות</Link>
            <Link href="/terms" className="hover:text-white">תנאי שימוש</Link>
            <Link href="/legal/supplier-agreement" className="hover:text-white">הסכם ספקים</Link>
            <Link href="/accessibility" className="hover:text-white">נגישות</Link>
            <Link href="/contact" className="hover:text-white">יצירת קשר</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
