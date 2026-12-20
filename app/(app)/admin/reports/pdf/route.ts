import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import type { NextRequest } from "next/server";
import { getCurrentProfile } from "@/lib/auth";
import { formatDate, statusLabel } from "@/lib/format";
import { getReport, reportRange, STATUS_ORDER } from "@/lib/reports";
import { createClient } from "@/lib/supabase/server";

// PK-32: the report as a PDF file. The standard PDF fonts have no peso sign,
// so amounts are written "PHP 1,234.00".
const money = (n: number) => `PHP ${Number(n).toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const GREEN = rgb(0.12, 0.3, 0.23);
const GREY = rgb(0.34, 0.38, 0.35);
const LINE = rgb(0.83, 0.85, 0.81);

export async function GET(request: NextRequest) {
  const profile = await getCurrentProfile();
  if (profile?.role !== "bplo_admin") return new Response("Only a BPLO admin can export reports.", { status: 403 });
  const supabase = await createClient();
  const { from, to } = reportRange(Object.fromEntries(request.nextUrl.searchParams));
  const { report, error } = await getReport(supabase, from, to);
  if (!report) return new Response(error ?? "The report could not be made.", { status: 400 });

  const pdf = await PDFDocument.create();
  pdf.setTitle(`PermitKo report ${from} to ${to}`);
  pdf.setAuthor("Cabuyao City BPLO");
  const font = await pdf.embedFont(StandardFonts.Helvetica);
  const bold = await pdf.embedFont(StandardFonts.HelveticaBold);
  const W = 595.28, H = 841.89, M = 50;
  let page: PDFPage = pdf.addPage([W, H]);
  let y = H - M;

  const newPageIfNeeded = (space: number) => { if (y - space < M) { page = pdf.addPage([W, H]); y = H - M; } };
  const text = (s: string, x: number, size = 10, f: PDFFont = font, color = rgb(0.09, 0.14, 0.11)) => page.drawText(s, { x, y, size, font: f, color });
  const right = (s: string, xRight: number, size = 10, f: PDFFont = font) => text(s, xRight - f.widthOfTextAtSize(s, size), size, f);

  // Header
  text("City of Cabuyao, Laguna", M, 10, bold, GREY); y -= 14;
  text("Business Permits and Licensing Office", M, 10, font, GREY); y -= 30;
  text("PermitKo Report", M, 22, bold, GREEN); y -= 20;
  text(`${formatDate(from)} to ${formatDate(to)}`, M, 11, font, GREY); y -= 14;
  text(`Prepared by ${profile.fullName || profile.email} on ${formatDate(new Date().toISOString())}`, M, 9, font, GREY); y -= 28;

  // Summary
  const summary: [string, string][] = [
    ["Applications received", `${report.received} (${report.new} new, ${report.renewal} renewal)`],
    ["Permits released", String(report.processing.released)],
    ["Collections", `${money(report.collections.total)} from ${report.collections.payments} payments`],
    ["Average days to release", report.processing.average_days === null ? "None" : `${report.processing.average_days} (fastest ${report.processing.fastest_days}, slowest ${report.processing.slowest_days})`],
  ];
  for (const [k, v] of summary) { text(k, M, 10, bold); text(v, M + 170, 10); y -= 16; }
  y -= 14;

  const table = (title: string, head: string[], rows: string[][], widths: number[]) => {
    newPageIfNeeded(60);
    text(title, M, 13, bold, GREEN); y -= 18;
    const cols = widths.reduce<number[]>((xs, w, i) => [...xs, (xs[i - 1] ?? M) + (i ? widths[i - 1] : 0)], []).map((x, i) => (i === 0 ? M : x));
    const row = (cells: string[], f: PDFFont) => {
      newPageIfNeeded(18);
      cells.forEach((c, i) => (i === 0 ? text(c, cols[i], 10, f) : right(c, cols[i] + widths[i], 10, f)));
      y -= 6; page.drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.5, color: LINE }); y -= 12;
    };
    row(head, bold);
    if (rows.length === 0) row(["None in this period", ...head.slice(1).map(() => "")], font);
    rows.forEach((r) => row(r, font));
    y -= 14;
  };

  table("Applications by status", ["Status", "Applications"], STATUS_ORDER.map((s) => [statusLabel(s), String(report.by_status[s] ?? 0)]), [345, 150]);
  table("By business type", ["Business type", "Applications", "Permits released"], report.by_type.map((r) => [r.name, String(r.applications), String(r.released)]), [245, 125, 125]);
  table("By barangay", ["Barangay", "Applications", "Permits released"], report.by_barangay.map((r) => [r.name, String(r.applications), String(r.released)]), [245, 125, 125]);
  table("Collections by business type", ["Business type", "Payments", "Amount"], report.collections.by_type.map((r) => [r.name, String(r.payments), money(r.amount)]), [245, 100, 150]);

  const bytes = await pdf.save();
  return new Response(Buffer.from(bytes), {
    headers: { "Content-Type": "application/pdf", "Content-Disposition": `attachment; filename="permitko-report-${from}-to-${to}.pdf"`, "Cache-Control": "no-store" },
  });
}
