# Top Eventer — Design System

The look: an editorial wedding atelier. Warm ivory paper, bronze, espresso ink, a Hebrew
serif for headings, real supplier photography leading every public surface, and one quiet,
consistent motion system. Hebrew, RTL, mobile first (375px must work).

Reference implementations: `src/app/page.tsx` (public page), `src/components/common/SupplierCard.tsx`,
`src/components/common/SiteFooter.tsx`, `src/components/ui/Button.tsx`, `src/components/ui/Modal.tsx`.
All tokens and motion utilities live in `src/app/globals.css`.

## Colour (Tailwind tokens)

| Token | Use |
|---|---|
| `surface` #FAF7F2 | page ground |
| `white` | cards, sheets, inputs |
| `ink` #221B16 / `ink-soft` | dark bands, footer, dark cards. Never `black`, `gray-800/900`, `slate-*` |
| `text-main`, `text-muted` | text. Never `text-gray-*` |
| `primary-strong` #8F6844 | filled buttons, links, active states, text in bronze (AA on ivory) |
| `primary-dark` #7A5636 | hover of `primary-strong` |
| `primary` #C4956A | decoration only: borders, rings, icons on dark, accents on `ink`. Not text on light, not a fill under white text |
| `primary-light`, `primary-wash` | tints, hover grounds, image placeholders |
| `border`, `border-strong` | hairlines. Never `border-gray-*` |
| `success`, `warning`, `danger` (+ `-light`) | status. Never `green-*`, `yellow-*`, `amber-*`, `red-*`, `emerald-*`, `rose-*`, `blue-*` |

No gradients as decoration, no pastel blobs, no glass. No violet.

## Type

- Headings `h1`, `h2` render in the display serif automatically (Frank Ruhl Libre). Use
  `font-display` to put the serif on anything else (names over photos, big numerals, dialog titles).
- Body and all UI: Heebo (default).
- Weights: headings `font-bold` (not `font-black`). Body 400, labels 600.
- Page title scale: public `text-3xl sm:text-4xl` (hero up to `lg:text-[3.25rem]`); dashboards `text-2xl sm:text-3xl`.
- Never `uppercase` or `tracking-widest` on Hebrew. No small eyebrow/kicker label above a heading: delete it.
- Numbers in data (prices, counts, dates, tables): add `tnum`.
- No emoji anywhere in UI. Use a `lucide-react` icon or nothing.
- No em dashes in copy; use a comma, colon or period.
- Do not change what the copy says (facts, claims, product terms). Trimming filler is fine.

## Shape and depth

- Radius: buttons and chips `rounded-full`; inputs `rounded-xl`; cards `rounded-2xl`; sheets/hero photos `rounded-3xl`.
- Shadows only from tokens: `shadow-[var(--shadow-card)]`, `--shadow-card-hover`, `--shadow-dropdown`, `--shadow-sheet`. No `shadow-md/lg/xl/2xl`.
- A card is a white `rounded-2xl` with `border border-border`. No nested cards. No coloured bar down one side of a box.
- Don't build a section from identical icon + heading + text cards. Prefer photographs, a typographic list with hairlines, or a table.
- Touch targets at least 44px.

## Motion (one system)

- Easing/duration come from the theme: Tailwind `transition`, `transition-colors` etc. already use the
  strong ease-out at 180ms. Never `transition-all`, never `ease-in`.
- Press: every `<button>` scales to 0.97 on press globally. For a pressable `<a>`/`<Link>` add class `pressable`.
- Hover lift for linked cards: class `lift`. Photo zoom inside a frame: wrapper `photo-zoom`
  (or `photo-zoom-target` on the img inside a `group`). Text link underline that draws: `link-draw`.
- Entrance: `rise` on a page's main blocks once on load, staggered with `style={{ "--i": n }}` (n = 0,1,2…,
  max ~5 steps). One entrance per page region, never on every list item of a long list, never on scroll.
- Dropdowns/popovers: `pop-in`. Dialogs use `ui/Modal` (bottom sheet on mobile, already animated).
- Loading: `Skeleton` shimmer for content, `Loader2 animate-spin` inside buttons.
- Only animate transform/opacity/clip-path. Everything already respects `prefers-reduced-motion`.

## Layout

- Public pages: `max-w-6xl mx-auto px-5 sm:px-6`, sections `py-16 sm:py-24`, alternate `surface` / `white` / one `ink` band.
- Dashboards (Operate): calm and dense. Page title (serif) + one line of context, then content. Tables on
  desktop, stacked rows on mobile. Brand shows in details (serif titles, tnum, bronze active states), not decoration.
- Forms: `ui/Input`, `ui/FormSelect`, `ui/DatePickerField` (never native date inputs). Label above field,
  error under its own field, one primary button per step.
- Empty states: `ui/EmptyState` with a real next action.
- RTL: logical utilities only (`ms-*`, `me-*`, `ps-*`, `pe-*`, `start-*`, `end-*`, `text-start`). `dir="ltr"` on phones, prices, Latin.
