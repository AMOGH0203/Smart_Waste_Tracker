import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import type { ListBinsResponseItem, ListAlertsResponseItem } from "@workspace/api-client-react";

type ZoneSummary = {
  zone: string;
  totalBins: number;
  averageLevel: number;
  criticalBins: number;
};

type BinStats = {
  total: number;
  ok: number;
  warning: number;
  critical: number;
  averageLevel: number;
  collectedToday: number;
};

const PRIMARY = [15, 118, 110] as [number, number, number];
const PRIMARY_LIGHT = [204, 237, 235] as [number, number, number];
const TEXT = [15, 23, 42] as [number, number, number];
const MUTED = [100, 116, 139] as [number, number, number];
const BORDER = [226, 232, 240] as [number, number, number];
const CRITICAL = [220, 38, 38] as [number, number, number];
const CRITICAL_LIGHT = [254, 226, 226] as [number, number, number];
const WARNING = [217, 119, 6] as [number, number, number];
const WARNING_LIGHT = [254, 243, 199] as [number, number, number];
const OK = [22, 163, 74] as [number, number, number];
const OK_LIGHT = [220, 252, 231] as [number, number, number];
const WHITE = [255, 255, 255] as [number, number, number];
const HEADER_BG = [15, 23, 42] as [number, number, number];

function timestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
}

function formatDate(d: Date = new Date()): string {
  return d.toLocaleDateString("en-US", {
    weekday: "long", year: "numeric", month: "long", day: "numeric",
  });
}

function formatTime(d: Date = new Date()): string {
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: true,
  });
}

function statusColor(status: string): [number, number, number] {
  if (status === "critical") return CRITICAL;
  if (status === "warning") return WARNING;
  return OK;
}

function statusBg(status: string): [number, number, number] {
  if (status === "critical") return CRITICAL_LIGHT;
  if (status === "warning") return WARNING_LIGHT;
  return OK_LIGHT;
}

function fillColor(level: number): [number, number, number] {
  if (level >= 90) return CRITICAL;
  if (level >= 70) return WARNING;
  return OK;
}

function statBox(
  doc: jsPDF,
  x: number,
  y: number,
  w: number,
  h: number,
  label: string,
  value: string,
  valueColor: [number, number, number] = TEXT
) {
  doc.setFillColor(...BORDER);
  doc.roundedRect(x, y, w, h, 2, 2, "F");
  doc.setFillColor(250, 251, 252);
  doc.roundedRect(x + 0.5, y + 0.5, w - 1, h - 1, 2, 2, "F");

  doc.setFontSize(7);
  doc.setTextColor(...MUTED);
  doc.setFont("helvetica", "normal");
  doc.text(label.toUpperCase(), x + w / 2, y + 8, { align: "center" });

  doc.setFontSize(18);
  doc.setFont("helvetica", "bold");
  doc.setTextColor(...valueColor);
  doc.text(value, x + w / 2, y + 22, { align: "center" });
}

export function exportShiftHandoverPDF(
  bins: ListBinsResponseItem[],
  alerts: ListAlertsResponseItem[],
  binStats: BinStats,
  zones: ZoneSummary[]
) {
  const doc = new jsPDF({ orientation: "portrait", unit: "pt", format: "letter" });
  const W = doc.internal.pageSize.getWidth();
  const now = new Date();

  const addPageNumber = () => {
    const pages = (doc.internal as { getNumberOfPages: () => number }).getNumberOfPages();
    for (let i = 1; i <= pages; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setTextColor(...MUTED);
      doc.setFont("helvetica", "normal");
      doc.text(`Page ${i} of ${pages}`, W / 2, 778, { align: "center" });
      doc.text("SYS:WASTE — Smart Waste Management System", W / 2, 788, { align: "center" });
    }
  };

  // ── Header banner ──────────────────────────────────────────────────────────
  doc.setFillColor(...HEADER_BG);
  doc.rect(0, 0, W, 80, "F");

  doc.setFillColor(...PRIMARY);
  doc.rect(0, 76, W, 4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(9);
  doc.setTextColor(...PRIMARY_LIGHT);
  doc.text("SYS:WASTE OPERATIONS", 36, 26);

  doc.setFontSize(22);
  doc.setTextColor(...WHITE);
  doc.text("Shift Handover Report", 36, 50);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(formatDate(now), W - 36, 34, { align: "right" });
  doc.text(`Generated at ${formatTime(now)}`, W - 36, 48, { align: "right" });

  // ── Stats row ──────────────────────────────────────────────────────────────
  let y = 100;
  const boxW = (W - 72 - 20) / 6;
  const boxH = 36;
  const gap = 4;
  const stats: [string, string, [number, number, number]][] = [
    ["Total Bins", String(binStats.total), PRIMARY],
    ["Critical", String(binStats.critical), CRITICAL],
    ["Warning", String(binStats.warning), WARNING],
    ["OK", String(binStats.ok), OK],
    ["Avg Fill", `${binStats.averageLevel.toFixed(1)}%`, fillColor(binStats.averageLevel)],
    ["Collected", String(binStats.collectedToday), PRIMARY],
  ];
  stats.forEach(([label, value, color], i) => {
    statBox(doc, 36 + i * (boxW + gap), y, boxW, boxH, label, value, color);
  });

  // ── Zone Breakdown ─────────────────────────────────────────────────────────
  y += boxH + 22;
  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...TEXT);
  doc.text("ZONE STATUS MATRIX", 36, y);

  doc.setDrawColor(...BORDER);
  doc.setLineWidth(0.5);
  doc.line(36, y + 3, W - 36, y + 3);
  y += 12;

  autoTable(doc, {
    startY: y,
    margin: { left: 36, right: 36 },
    head: [["Zone", "Total Bins", "Critical", "Warning", "OK", "Avg Fill Level"]],
    body: zones.map((z) => {
      const zBins = bins.filter((b) => b.zone === z.zone);
      const warningCount = zBins.filter((b) => b.status === "warning").length;
      const okCount = zBins.filter((b) => b.status === "ok").length;
      return [
        z.zone,
        z.totalBins,
        z.criticalBins,
        warningCount,
        okCount,
        `${z.averageLevel.toFixed(1)}%`,
      ];
    }),
    styles: {
      font: "helvetica", fontSize: 9, cellPadding: 5,
      textColor: TEXT, lineColor: BORDER, lineWidth: 0.5,
    },
    headStyles: {
      fillColor: HEADER_BG, textColor: WHITE,
      fontSize: 8, fontStyle: "bold", halign: "center",
    },
    columnStyles: {
      0: { fontStyle: "bold" },
      1: { halign: "center" },
      2: { halign: "center", textColor: CRITICAL, fontStyle: "bold" },
      3: { halign: "center", textColor: WARNING, fontStyle: "bold" },
      4: { halign: "center", textColor: OK, fontStyle: "bold" },
      5: { halign: "center" },
    },
    alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
  });

  // ── Alert Summary ──────────────────────────────────────────────────────────
  const afterZone = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY;
  y = afterZone + 22;

  doc.setFont("helvetica", "bold");
  doc.setFontSize(10);
  doc.setTextColor(...TEXT);
  doc.text("ALERT SUMMARY", 36, y);
  doc.setLineWidth(0.5);
  doc.setDrawColor(...BORDER);
  doc.line(36, y + 3, W - 36, y + 3);
  y += 12;

  const alertsByType = new Map<string, { total: number; unacked: number; critical: number }>();
  for (const a of alerts) {
    const key = a.type.replace(/_/g, " ").toUpperCase();
    const prev = alertsByType.get(key) ?? { total: 0, unacked: 0, critical: 0 };
    alertsByType.set(key, {
      total: prev.total + 1,
      unacked: prev.unacked + (a.acknowledged ? 0 : 1),
      critical: prev.critical + (a.severity === "critical" ? 1 : 0),
    });
  }
  const unackedTotal = alerts.filter((a) => !a.acknowledged).length;
  const criticalTotal = alerts.filter((a) => a.severity === "critical").length;

  autoTable(doc, {
    startY: y,
    margin: { left: 36, right: 36 },
    head: [["Alert Type", "Total", "Critical", "Unacknowledged"]],
    body: [
      ...Array.from(alertsByType.entries()).map(([type, counts]) => [
        type, counts.total, counts.critical, counts.unacked,
      ]),
      ["TOTAL", alerts.length, criticalTotal, unackedTotal],
    ],
    styles: {
      font: "helvetica", fontSize: 9, cellPadding: 5,
      textColor: TEXT, lineColor: BORDER, lineWidth: 0.5,
    },
    headStyles: {
      fillColor: HEADER_BG, textColor: WHITE,
      fontSize: 8, fontStyle: "bold", halign: "center",
    },
    columnStyles: {
      0: { fontStyle: "bold" },
      1: { halign: "center" },
      2: { halign: "center", textColor: CRITICAL, fontStyle: "bold" },
      3: { halign: "center", textColor: WARNING, fontStyle: "bold" },
    },
    alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
    didParseCell: (data) => {
      if (data.row.index === alertsByType.size) {
        data.cell.styles.fillColor = HEADER_BG as [number, number, number];
        data.cell.styles.textColor = WHITE;
        data.cell.styles.fontStyle = "bold";
      }
    },
  });

  // ── Bin Status Detail (new page) ───────────────────────────────────────────
  doc.addPage();

  doc.setFillColor(...HEADER_BG);
  doc.rect(0, 0, W, 40, "F");
  doc.setFillColor(...PRIMARY);
  doc.rect(0, 36, W, 4, "F");

  doc.setFont("helvetica", "bold");
  doc.setFontSize(14);
  doc.setTextColor(...WHITE);
  doc.text("Bin Status Detail", 36, 26);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.setTextColor(148, 163, 184);
  doc.text(`${bins.length} bins · sorted by fill level (highest first)`, W - 36, 26, { align: "right" });

  const sortedBins = [...bins].sort((a, b) => b.level - a.level);

  autoTable(doc, {
    startY: 56,
    margin: { left: 36, right: 36 },
    head: [["Bin", "Zone", "Address", "Fill %", "Capacity", "Status", "Battery %", "Last Updated"]],
    body: sortedBins.map((b) => [
      b.name,
      b.zone,
      b.address,
      `${Math.round(b.level)}%`,
      `${b.capacity}L`,
      b.status.toUpperCase(),
      `${Math.round(b.batteryLevel)}%`,
      new Date(b.lastUpdated).toLocaleString("en-US", {
        month: "short", day: "numeric",
        hour: "2-digit", minute: "2-digit", hour12: true,
      }),
    ]),
    styles: {
      font: "helvetica", fontSize: 8, cellPadding: 4,
      textColor: TEXT, lineColor: BORDER, lineWidth: 0.5,
    },
    headStyles: {
      fillColor: HEADER_BG, textColor: WHITE,
      fontSize: 7.5, fontStyle: "bold", halign: "center",
    },
    columnStyles: {
      0: { fontStyle: "bold", cellWidth: 58 },
      1: { cellWidth: 56 },
      2: { cellWidth: "auto" as unknown as number },
      3: { halign: "center", cellWidth: 36, fontStyle: "bold" },
      4: { halign: "center", cellWidth: 44 },
      5: { halign: "center", cellWidth: 48, fontStyle: "bold" },
      6: { halign: "center", cellWidth: 44 },
      7: { halign: "right", cellWidth: 80 },
    },
    alternateRowStyles: { fillColor: [248, 250, 252] as [number, number, number] },
    didParseCell: (data) => {
      if (data.column.index === 3 && data.section === "body") {
        const level = parseFloat(String(data.cell.raw));
        data.cell.styles.textColor = fillColor(level);
      }
      if (data.column.index === 5 && data.section === "body") {
        const raw = String(data.cell.raw).toLowerCase();
        data.cell.styles.textColor = statusColor(raw);
        data.cell.styles.fillColor = statusBg(raw);
      }
      if (data.column.index === 6 && data.section === "body") {
        const pct = parseFloat(String(data.cell.raw));
        if (pct < 20) data.cell.styles.textColor = CRITICAL;
        else if (pct < 40) data.cell.styles.textColor = WARNING;
      }
    },
  });

  addPageNumber();
  doc.save(`shift-handover-report_${timestamp()}.pdf`);
}
