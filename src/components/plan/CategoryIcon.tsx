import {
  Armchair,
  Brush,
  Camera,
  ClipboardList,
  Flower2,
  Images,
  Landmark,
  Music,
  Scissors,
  Sparkles,
  UtensilsCrossed,
  Video,
  type LucideIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";

// One drawn icon per supplier category, in the system's stroke (replaces emoji).
const ICONS: Record<string, LucideIcon> = {
  VENUE: Landmark,
  CATERING: UtensilsCrossed,
  PHOTOGRAPHER: Camera,
  VIDEOGRAPHER: Video,
  PHOTO_BOOTH: Images,
  DJ: Music,
  HAIR_STYLIST: Scissors,
  MAKEUP_ARTIST: Brush,
  EVENT_PRODUCER: ClipboardList,
  BRIDAL_SUITE: Armchair,
  FLORIST: Flower2,
};

interface CategoryIconProps {
  category: string;
  className?: string;
}

export default function CategoryIcon({ category, className }: CategoryIconProps) {
  const Icon = ICONS[category] ?? Sparkles;
  return <Icon aria-hidden className={cn("h-5 w-5", className)} strokeWidth={1.75} />;
}
