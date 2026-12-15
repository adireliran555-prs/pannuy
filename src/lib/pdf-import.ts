// Import a supplier's details from a PDF brochure or price quote.
//
// A PDF has no reading order: it is a bag of positioned words, and pricing
// cards usually sit side by side. `pdfToLayout` rebuilds text lines from the
// positions (right-to-left), and separately rebuilds the lines of each pricing
// card so a card's name, price and "includes" list stay together.
//
// `pdfToLayout` is isomorphic: the browser runs it on an uploaded file (so the
// file itself never has to fit in a request body) and the server runs it on a
// PDF fetched by URL.
import {
  cleanBioText,
  extractAreas,
  extractPriceRange,
  inferCategory,
  packagesFromLines,
  type ImportedPackage,
  type ParsedPage,
} from "@/lib/landing-import";

export interface PdfLayout {
  /** All text, top to bottom, one visual line segment per entry. */
  lines: string[];
  /** Lines regrouped per pricing card, cards one after another. */
  cardLines: string[];
}

export const PDF_MAX_PAGES = 30;
export const PDF_MAX_LINES = 4000;
const MAX_LINE_CHARS = 300;

interface Word {
  str: string;
  x: number; // left edge
  y: number; // baseline, PDF units (up is positive)
  w: number;
  h: number;
  ltr: boolean;
}

interface Segment {
  text: string;
  left: number;
  right: number;
  y: number;
  h: number;
}

/** Tidy text rebuilt from separate glyph runs. */
function tidy(text: string): string {
  return text
    .replace(/\s+/g, " ")
    .replace(/\s+([.,:;!?])/g, "$1")
    .replace(/\(\s+/g, "(")
    .replace(/\s+\)/g, ")")
    .trim()
    .slice(0, MAX_LINE_CHARS);
}

/** Ends one pricing card's lines inside `cardLines`. */
const CARD_SEPARATOR = "—";

const STANDALONE_PRICE =
  /^(?:₪\s*(?:\d{1,3}(?:,\d{3})+|\d{3,6})|(?:\d{1,3}(?:,\d{3})+|\d{3,6})\s*(?:₪|ש["״]ח|שח))$/;

/** Letter-spaced text ("ה כ י  פ ו פ ו ל ר י ת") comes out one glyph per
 *  token. Glue it back; word breaks are lost, which is fine for a badge. */
function untrack(text: string): string {
  const tokens = text.split(" ");
  const single = tokens.filter((t) => t.length === 1).length;
  return tokens.length >= 6 && single / tokens.length > 0.7 ? tokens.join("") : text;
}

/** Words on one baseline → text segments, split where a column gap opens. */
function rowToSegments(row: Word[]): Segment[] {
  const sorted = [...row].sort((a, b) => b.x - a.x); // right to left
  const groups: Word[][] = [];
  for (const word of sorted) {
    const group = groups[groups.length - 1];
    const prev = group?.[group.length - 1];
    const gap = prev ? prev.x - (word.x + word.w) : 0;
    if (!group || gap > Math.max(14, 1.6 * Math.max(prev!.h, word.h))) groups.push([word]);
    else group.push(word);
  }

  return groups.map((group) => {
    // Hebrew reads right to left, but a run of Latin/number words inside it
    // ("Save the Date", "₪ 5,000") reads left to right: flip those runs back.
    const ordered: Word[] = [];
    let run: Word[] = [];
    const flush = () => {
      ordered.push(...run.reverse());
      run = [];
    };
    const rtlLine = group.some((w) => /[֐-׿]/.test(w.str));
    for (const word of group) {
      // Only real Latin/number words form a left-to-right run; punctuation
      // between them stays where the line put it.
      if (rtlLine && /[A-Za-z0-9]/.test(word.str) && !/[֐-׿]/.test(word.str)) run.push(word);
      else {
        flush();
        ordered.push(word);
      }
    }
    flush();
    // In a right-to-left line the stored bracket glyphs are the mirrored ones.
    const mirror = (str: string) =>
      rtlLine && /^[()[\]]+$/.test(str.trim())
        ? str.replace(/[()[\]]/g, (c) => ({ "(": ")", ")": "(", "[": "]", "]": "[" })[c] ?? c)
        : str;
    return {
      text: untrack(tidy(ordered.map((w) => mirror(w.str.trim())).join(" "))),
      left: Math.min(...group.map((w) => w.x)),
      right: Math.max(...group.map((w) => w.x + w.w)),
      y: group[0].y,
      h: Math.max(...group.map((w) => w.h)),
    };
  });
}

function pageSegments(words: Word[]): Segment[] {
  const sorted = [...words].sort((a, b) => b.y - a.y);
  const rows: Word[][] = [];
  for (const word of sorted) {
    const row = rows[rows.length - 1];
    if (row && Math.abs(row[0].y - word.y) <= Math.max(2.5, 0.35 * word.h)) row.push(word);
    else rows.push([word]);
  }
  return rows.flatMap(rowToSegments).filter((s) => s.text.length > 0);
}

/** Lines of each pricing card: what sits above and below a standalone price,
 *  inside the horizontal slice that belongs to that price. */
function cardLinesOf(segments: Segment[]): string[] {
  const prices = segments.filter((s) => STANDALONE_PRICE.test(s.text));
  const out: string[] = [];
  const center = (s: Segment) => (s.left + s.right) / 2;

  for (const price of [...prices].sort((a, b) => center(b) - center(a))) {
    // Neighbouring cards are prices at about the same height.
    const band = prices.filter((p) => p !== price && Math.abs(p.y - price.y) < 70);
    const rightNeighbour = band.filter((p) => center(p) > center(price)).sort((a, b) => center(a) - center(b))[0];
    const leftNeighbour = band.filter((p) => center(p) < center(price)).sort((a, b) => center(b) - center(a))[0];
    const maxX = rightNeighbour ? (center(rightNeighbour) + center(price)) / 2 : Infinity;
    const minX = leftNeighbour ? (center(leftNeighbour) + center(price)) / 2 : -Infinity;

    const column = segments
      .filter((s) => center(s) > minX && center(s) < maxX)
      .sort((a, b) => b.y - a.y);
    const at = column.indexOf(price);

    // Wrapped lines of one bullet or heading sit close together; merge them
    // into paragraphs. A wide vertical gap ends the card.
    const walk = (from: number, step: 1 | -1, limit: number): string[] => {
      const paragraphs: Segment[][] = [];
      let prev = price;
      for (let i = from; i >= 0 && i < column.length && paragraphs.length <= limit; i += step) {
        const seg = column[i];
        if (STANDALONE_PRICE.test(seg.text)) break;
        const gap = Math.abs(prev.y - seg.y);
        const lineHeight = Math.max(prev.h, seg.h);
        if (gap > 4.5 * lineHeight && prev !== price) break;
        const current = paragraphs[paragraphs.length - 1];
        // Same paragraph only when it is the same type size, tightly leaded:
        // a heading and the text under it are different sizes.
        const sameSize = Math.max(prev.h, seg.h) / Math.min(prev.h, seg.h) <= 1.2;
        if (current && prev !== price && sameSize && gap <= 1.6 * Math.min(prev.h, seg.h)) {
          if (step === 1) current.push(seg);
          else current.unshift(seg);
        } else {
          paragraphs.push([seg]);
        }
        prev = seg;
      }
      const texts = paragraphs.slice(0, limit).map((para) => tidy(para.map((s) => s.text).join(" ")));
      return step === 1 ? texts : texts.reverse();
    };

    out.push(...walk(at - 1, -1, 4), price.text, ...walk(at + 1, 1, 13));
    out.push(CARD_SEPARATOR);
  }
  return out;
}

export async function pdfToLayout(data: Uint8Array): Promise<PdfLayout> {
  const { getDocumentProxy } = await import("unpdf");
  const pdf = await getDocumentProxy(data);
  const lines: string[] = [];
  const cardLines: string[] = [];

  const pages = Math.min(pdf.numPages, PDF_MAX_PAGES);
  for (let n = 1; n <= pages; n++) {
    const page = await pdf.getPage(n);
    const content = await page.getTextContent();
    const words: Word[] = [];
    for (const item of content.items) {
      if (!("str" in item) || !item.str.trim()) continue;
      words.push({
        str: item.str,
        x: item.transform[4],
        y: item.transform[5],
        w: item.width,
        h: item.height || Math.abs(item.transform[3]) || 10,
        ltr: item.dir === "ltr",
      });
    }
    const segments = pageSegments(words);
    for (const s of segments) lines.push(s.text);
    cardLines.push(...cardLinesOf(segments));
    if (lines.length >= PDF_MAX_LINES) break;
  }

  return { lines: lines.slice(0, PDF_MAX_LINES), cardLines: cardLines.slice(0, PDF_MAX_LINES) };
}

/** Accepts a layout that came from the browser: keep it bounded and textual. */
export function sanitizePdfLayout(input: unknown): PdfLayout | null {
  const clean = (value: unknown): string[] | null =>
    Array.isArray(value)
      ? value
          .filter((v): v is string => typeof v === "string")
          .slice(0, PDF_MAX_LINES)
          .map((v) => v.slice(0, MAX_LINE_CHARS))
      : null;
  if (!input || typeof input !== "object") return null;
  const lines = clean((input as { lines?: unknown }).lines);
  const cardLines = clean((input as { cardLines?: unknown }).cardLines);
  if (!lines || lines.length === 0) return null;
  return { lines, cardLines: cardLines ?? [] };
}

/** The description: the first run of real Hebrew sentences in the document. */
function bioFromLines(lines: string[]): string | null {
  const parts: string[] = [];
  let length = 0;
  for (const line of lines) {
    const hebrew = (line.match(/[֐-׿]/g) ?? []).length;
    const isSentence = line.length >= 40 && hebrew / line.length > 0.5 && !/₪|ש["״]ח/.test(line);
    if (isSentence) {
      parts.push(line);
      length += line.length;
      if (length >= 900) break;
    } else if (parts.length > 0 && length >= 200) {
      break;
    } else if (parts.length > 0 && line.length < 15) {
      // A heading between paragraphs before we have enough text: start over.
      parts.length = 0;
      length = 0;
    }
  }
  const bio = cleanBioText(parts.join(" ")).slice(0, 1000);
  return bio.length >= 40 ? bio : null;
}

export function parsePdfLayout(layout: PdfLayout, sourceUrl: string): ParsedPage {
  const text = layout.lines.join(" ");

  // One package per pricing card. Later cards that repeat an earlier package
  // (an order summary, a recap page) are dropped.
  const fromCards: ImportedPackage[] = [];
  let card: string[] = [];
  for (const line of [...layout.cardLines, CARD_SEPARATOR]) {
    if (line !== CARD_SEPARATOR) {
      card.push(line);
      continue;
    }
    const pkg = packagesFromLines(card)[0];
    card = [];
    if (!pkg) continue;
    const repeat = fromCards.some(
      (p) => p.nameHe === pkg.nameHe || (p.price === pkg.price && (p.nameHe.includes(pkg.nameHe) || pkg.nameHe.includes(p.nameHe)))
    );
    if (repeat) continue;
    // A long token without spaces is letter-spaced decoration, not an item.
    fromCards.push({ ...pkg, includes: pkg.includes.filter((t) => !/^\S{20,}$/.test(t)) });
  }
  // No side-by-side cards found: read the document top to bottom instead.
  const packages = fromCards.length > 0 ? fromCards.slice(0, 3) : packagesFromLines(layout.lines);
  const priceRange = extractPriceRange(text, packages[0]?.price ?? null);
  const phone = text.match(/(?:\+972|0)\s?5\d(?:[\s-]?\d){7}/);
  const email = text.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i);

  return {
    sourceUrl,
    // A brochure has no reliable title; the supplier already entered a name.
    name: null,
    bioHe: bioFromLines(layout.lines),
    phone: phone ? phone[0].replace(/^\+972/, "0").replace(/\D/g, "") : null,
    email: email?.[0] ?? null,
    category: inferCategory(text),
    serviceAreas: extractAreas(text),
    basePriceFrom: priceRange.from,
    basePriceTo: priceRange.to,
    packages,
    rawImages: [],
  };
}
