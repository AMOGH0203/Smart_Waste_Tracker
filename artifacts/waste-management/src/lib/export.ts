import type { ListBinsResponseItem, ListAlertsResponseItem } from "@workspace/api-client-react";

function escapeCell(val: string | number | boolean | null | undefined): string {
  const s = String(val ?? "");
  if (s.includes(",") || s.includes('"') || s.includes("\n")) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

function buildCsv(headers: string[], rows: (string | number | boolean | null | undefined)[][]): string {
  const lines = [
    headers.map(escapeCell).join(","),
    ...rows.map((r) => r.map(escapeCell).join(",")),
  ];
  return lines.join("\r\n");
}

function downloadCsv(filename: string, csv: string) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

function timestamp(): string {
  return new Date().toISOString().replace(/[:.]/g, "-").slice(0, 19);
}

export function exportBinReport(bins: ListBinsResponseItem[]) {
  const headers = [
    "Bin ID", "Name", "Zone", "Address", "Sensor ID",
    "Fill Level (%)", "Capacity (L)", "Status",
    "Battery Level (%)", "Last Updated",
  ];
  const rows = bins.map((b) => [
    b.id, b.name, b.zone, b.address, b.sensorId,
    Math.round(b.level), b.capacity, b.status.toUpperCase(),
    Math.round(b.batteryLevel), b.lastUpdated,
  ]);
  downloadCsv(`bin-status-report_${timestamp()}.csv`, buildCsv(headers, rows));
}

export function exportAlertReport(alerts: ListAlertsResponseItem[]) {
  const headers = [
    "Alert ID", "Bin ID", "Bin Name", "Zone",
    "Type", "Severity", "Message", "Acknowledged", "Created At",
  ];
  const rows = alerts.map((a) => [
    a.id, a.binId, a.binName, a.binZone,
    a.type.replace(/_/g, " ").toUpperCase(),
    a.severity.toUpperCase(),
    a.message, a.acknowledged ? "Yes" : "No", a.createdAt,
  ]);
  downloadCsv(`alert-report_${timestamp()}.csv`, buildCsv(headers, rows));
}

export function exportFullReport(bins: ListBinsResponseItem[], alerts: ListAlertsResponseItem[]) {
  const now = new Date().toLocaleString();
  const total = bins.length;
  const critical = bins.filter((b) => b.status === "critical").length;
  const warning = bins.filter((b) => b.status === "warning").length;
  const ok = bins.filter((b) => b.status === "ok").length;
  const avgLevel = total ? (bins.reduce((s, b) => s + b.level, 0) / total).toFixed(1) : "0";
  const unackedAlerts = alerts.filter((a) => !a.acknowledged).length;

  const summarySection = [
    "SMART WASTE MANAGEMENT — SHIFT HANDOVER REPORT",
    `Generated: ${now}`,
    "",
    "SUMMARY",
    `Total Bins,${total}`,
    `OK,${ok}`,
    `Warning,${warning}`,
    `Critical,${critical}`,
    `Average Fill Level (%),${avgLevel}`,
    `Unacknowledged Alerts,${unackedAlerts}`,
    "",
    "BIN STATUS",
  ].join("\r\n");

  const binHeaders = ["Bin ID", "Name", "Zone", "Address", "Fill Level (%)", "Capacity (L)", "Status", "Battery (%)", "Last Updated"];
  const binRows = bins
    .sort((a, b) => b.level - a.level)
    .map((b) => [b.id, b.name, b.zone, b.address, Math.round(b.level), b.capacity, b.status.toUpperCase(), Math.round(b.batteryLevel), b.lastUpdated]);

  const alertSection = [
    "",
    "ALERTS",
  ].join("\r\n");

  const alertHeaders = ["Alert ID", "Bin Name", "Zone", "Type", "Severity", "Message", "Acknowledged", "Created At"];
  const alertRows = alerts.map((a) => [
    a.id, a.binName, a.binZone,
    a.type.replace(/_/g, " ").toUpperCase(),
    a.severity.toUpperCase(),
    a.message, a.acknowledged ? "Yes" : "No", a.createdAt,
  ]);

  const csv = [
    summarySection,
    buildCsv(binHeaders, binRows),
    alertSection,
    buildCsv(alertHeaders, alertRows),
  ].join("\r\n");

  downloadCsv(`waste-mgmt-report_${timestamp()}.csv`, csv);
}
