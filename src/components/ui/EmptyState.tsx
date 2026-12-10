import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Heart,
  Hourglass,
  Inbox,
  Landmark,
  Link2,
  Map,
  Search,
  SearchX,
  Wallet,
  XCircle,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import Button from "./Button";

interface EmptyStateProps {
  /** Legacy glyph key. Rendered as a drawn icon, never as an emoji. */
  emoji?: string;
  title: string;
  description?: string;
  ctaLabel?: string;
  onCta?: () => void;
  className?: string;
}

// Callers still pass a glyph; map each to a drawn icon in the system's stroke.
const ICONS: Record<string, LucideIcon> = {
  "🔍": Search,
  "🔎": Search,
  "🗺️": Map,
  "🗺": Map,
  "⚠️": AlertTriangle,
  "⚠": AlertTriangle,
  "😕": SearchX,
  "🤍": Heart,
  "📅": CalendarDays,
  "✅": CheckCircle2,
  "❌": XCircle,
  "💰": Wallet,
  "🏦": Landmark,
  "🔗": Link2,
  "⏳": Hourglass,
};

export default function EmptyState({
  emoji = "🔍",
  title,
  description,
  ctaLabel,
  onCta,
  className,
}: EmptyStateProps) {
  const Icon = ICONS[emoji] ?? Inbox;

  return (
    <div
      className={cn(
        "rise flex flex-col items-center justify-center px-6 py-14 text-center",
        className
      )}
    >
      <div
        aria-hidden
        className="flex h-14 w-14 items-center justify-center rounded-full border border-border-strong/70 bg-primary-wash text-primary-strong"
      >
        <Icon className="h-6 w-6" strokeWidth={1.75} />
      </div>
      <h3 className="font-display mt-5 text-xl font-bold text-text-main">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-text-muted">{description}</p>
      )}
      {ctaLabel && onCta && (
        <Button onClick={onCta} className="mt-6">
          {ctaLabel}
        </Button>
      )}
    </div>
  );
}
