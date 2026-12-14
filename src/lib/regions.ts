// Canonical region taxonomy shared by customer search/onboarding and supplier
// service-area selection so that filters actually match supplier data.
// (Suppliers serving "כל הארץ" are matched automatically server-side.)
export const REGIONS = [
  { id: "מרכז", label: "מרכז", emoji: "🏙️" },
  { id: "גוש דן", label: "גוש דן", emoji: "🌆" },
  { id: "תל אביב", label: "תל אביב", emoji: "🌃" },
  { id: "השרון", label: "השרון", emoji: "🌊" },
  { id: "ירושלים", label: "ירושלים", emoji: "🏛️" },
  { id: "חיפה", label: "חיפה", emoji: "⚓" },
  { id: "הצפון", label: "צפון", emoji: "🌿" },
  { id: "הדרום", label: "דרום", emoji: "🌵" },
  { id: "שפלה", label: "שפלה", emoji: "🌾" },
  { id: "אילת", label: "אילת", emoji: "🏖️" },
] as const;

export const REGION_IDS = REGIONS.map((r) => r.id);

/**
 * Where a supplier works, for display. We show service areas, never the
 * supplier's home city: where they live doesn't matter to a customer.
 */
export function serviceAreaLabel(areas: string[] | null | undefined): string {
  const list = (areas ?? []).filter(Boolean);
  if (list.length === 0) return "";
  if (list.includes("כל הארץ")) return "כל הארץ";
  if (list.length <= 2) return list.join(", ");
  return `${list[0]}, ${list[1]} ועוד ${list.length - 2}`;
}
