import { NextRequest, NextResponse } from "next/server";
import { redactPii } from "@/lib/pii";
import { requireSupplierSession } from "@/lib/api-auth";
import { getAppUrl } from "@/lib/app-url";
import { mirrorImagesParallel } from "@/lib/cloudinary-server";
import { resolveSiteImport, type ParsedPage } from "@/lib/landing-import";
import { parsePdfLayout, pdfToLayout, sanitizePdfLayout } from "@/lib/pdf-import";
import { parsePublicHttpUrl, safeFetch } from "@/lib/safe-fetch";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

function fetchHeaders(): Record<string, string> {
  return {
    "User-Agent": `Mozilla/5.0 (compatible; PannuyBot/1.0; +${getAppUrl()})`,
    Accept: "text/html,application/xhtml+xml,application/pdf",
  };
}

const PDF_MAX_BYTES = 25 * 1024 * 1024;

/** Set when the link turned out to be a PDF rather than a web page. */
type PdfSink = { bytes: Uint8Array | null };

async function fetchHtml(
  url: string,
  pdfSink?: PdfSink
): Promise<{ html: string; finalUrl: string } | null> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12_000);
  try {
    // SSRF guard: DNS-checked, manual redirects (max 3), each hop re-validated.
    const fetched = await safeFetch(url, {
      headers: fetchHeaders(),
      signal: controller.signal,
    });
    if (!fetched || !fetched.res.ok) return null;
    const type = fetched.res.headers.get("content-type") ?? "";
    if (/application\/pdf/i.test(type) || /\.pdf(?:$|\?)/i.test(fetched.finalUrl || url)) {
      const size = Number(fetched.res.headers.get("content-length") ?? 0);
      if (pdfSink && !pdfSink.bytes && size <= PDF_MAX_BYTES) {
        const buf = new Uint8Array(await fetched.res.arrayBuffer());
        if (buf.byteLength <= PDF_MAX_BYTES) pdfSink.bytes = buf;
      }
      return null;
    }
    const html = (await fetched.res.text()).slice(0, 1_500_000);
    return { html, finalUrl: fetched.finalUrl || url };
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

export async function POST(request: NextRequest) {
  const { error } = requireSupplierSession(request);
  if (error) return error;

  const body = await request.json().catch(() => ({}));
  const startedAt = Date.now();

  // An uploaded PDF is read in the browser; only its text lines arrive here.
  const uploadedPdf = body.pdf ? sanitizePdfLayout(body.pdf) : null;
  if (body.pdf && !uploadedPdf) {
    return NextResponse.json(
      { success: false, error: "לא הצלחנו לקרוא טקסט מהקובץ. ייתכן שהוא סרוק כתמונה." },
      { status: 422 }
    );
  }

  const url = uploadedPdf ? null : parsePublicHttpUrl(String(body.url ?? ""));
  if (!uploadedPdf && !url) {
    return NextResponse.json(
      { success: false, error: "כתובת אתר לא תקינה" },
      { status: 400 }
    );
  }

  try {
    let parsed: ParsedPage;
    let followedUrls: string[] = [];
    let source: "site" | "pdf" = "site";

    if (uploadedPdf) {
      parsed = parsePdfLayout(uploadedPdf, "pdf");
      source = "pdf";
    } else {
      const pdfSink: PdfSink = { bytes: null };
      try {
        ({ parsed, followedUrls } = await resolveSiteImport(url!.toString(), (u) => fetchHtml(u, pdfSink)));
      } catch (err) {
        // The link is a PDF (a brochure or price quote), not a web page.
        if (!pdfSink.bytes) throw err;
        parsed = parsePdfLayout(await pdfToLayout(pdfSink.bytes), url!.toString());
        source = "pdf";
      }
    }
    const mirrored = await mirrorImagesParallel(parsed.rawImages, 3);
    const durationMs = Date.now() - startedAt;

    return NextResponse.json({
      success: true,
      data: {
        source,
        sourceUrl: parsed.sourceUrl,
        followedUrls,
        name: redactPii(parsed.name ?? "") || parsed.name,
        bioHe: parsed.bioHe ? redactPii(parsed.bioHe) : parsed.bioHe,
        phone: parsed.phone,
        email: parsed.email,
        category: parsed.category,
        serviceAreas: parsed.serviceAreas,
        basePriceFrom: parsed.basePriceFrom,
        basePriceTo: parsed.basePriceTo,
        packages: parsed.packages
          .filter((p) => p.price > 0)
          .map((p) => ({
            ...p,
            nameHe: redactPii(p.nameHe),
            includes: p.includes.map((t) => redactPii(t)),
          })),
        images: mirrored.map((m) => m.url),
        imageUploads: mirrored.map(({ url: imageUrl, publicId }) => ({ url: imageUrl, publicId })),
        stats: {
          durationMs,
          imagesFound: parsed.rawImages.length,
          imagesMirrored: mirrored.length,
          packagesFound: parsed.packages.filter((p) => p.price > 0).length,
          pagesScanned: followedUrls.length + 1,
        },
      },
    });
  } catch (err) {
    console.error("[POST /api/supplier/import-landing]", err);
    return NextResponse.json(
      { success: false, error: "לא הצלחנו לנתח את האתר. נסו כתובת אחרת." },
      { status: 422 }
    );
  }
}
