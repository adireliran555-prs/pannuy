// Browser side of the landing import: a link is scanned by the server; a PDF
// file is read here (so it never has to fit in a request body) and only its
// text lines are sent.
export const PDF_READ_ERROR = "לא הצלחנו לקרוא טקסט מהקובץ. ייתכן שהוא סרוק כתמונה.";

export async function landingImportBody(source: { url: string } | { file: File }): Promise<string> {
  if ("url" in source) return JSON.stringify({ url: source.url });
  const { pdfToLayout } = await import("@/lib/pdf-import");
  const layout = await pdfToLayout(new Uint8Array(await source.file.arrayBuffer()));
  if (layout.lines.length === 0) throw new Error(PDF_READ_ERROR);
  return JSON.stringify({ pdf: layout });
}
