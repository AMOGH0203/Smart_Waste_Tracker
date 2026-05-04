import { useState } from "react";
import { useListBins, useListAlerts, useGetDashboard } from "@workspace/api-client-react";
import { exportBinReport, exportAlertReport, exportFullReport } from "@/lib/export";
import { exportShiftHandoverPDF } from "@/lib/export-pdf";
import { Download, FileText, AlertTriangle, ClipboardList, FileCheck } from "lucide-react";

type ExportOption = {
  id: string;
  label: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  action: () => void;
  badge?: string;
};

export function ExportDialog({ onClose }: { onClose: () => void }) {
  const [exported, setExported] = useState<string | null>(null);
  const { data: bins = [] } = useListBins();
  const { data: alerts = [] } = useListAlerts();
  const { data: dashboard } = useGetDashboard();

  function run(id: string, action: () => void) {
    action();
    setExported(id);
    setTimeout(() => setExported(null), 2500);
  }

  const options: ExportOption[] = [
    {
      id: "pdf",
      label: "Shift Handover Report",
      description: "Full summary, zone matrix, alert breakdown & bin detail",
      icon: FileCheck,
      badge: "PDF",
      action: () => {
        if (!dashboard) return;
        exportShiftHandoverPDF(bins, alerts, dashboard.binStats, dashboard.zones);
      },
    },
    {
      id: "bins",
      label: "Bin Status Report",
      description: `${bins.length} bins — fill levels, status, battery, last updated`,
      icon: FileText,
      badge: "CSV",
      action: () => exportBinReport(bins),
    },
    {
      id: "alerts",
      label: "Alert Report",
      description: `${alerts.length} alerts — type, severity, acknowledgement status`,
      icon: AlertTriangle,
      badge: "CSV",
      action: () => exportAlertReport(alerts),
    },
    {
      id: "full",
      label: "Full Shift Report",
      description: "Combined summary, all bins, and all alerts in one file",
      icon: ClipboardList,
      badge: "CSV",
      action: () => exportFullReport(bins, alerts),
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
      <div className="relative bg-card border border-border rounded-xl shadow-2xl w-full max-w-sm mx-4 overflow-hidden">
        <div className="px-5 pt-5 pb-4 border-b border-border">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-mono font-bold text-base">Export Report</h2>
              <p className="text-xs text-muted-foreground mt-0.5">Download PDF or CSV files for shift handover</p>
            </div>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground transition-colors text-lg leading-none"
            >
              ×
            </button>
          </div>
        </div>

        <div className="p-3 space-y-2">
          {options.map((opt) => {
            const Icon = opt.icon;
            const done = exported === opt.id;
            const isPdf = opt.id === "pdf";
            return (
              <button
                key={opt.id}
                onClick={() => run(opt.id, opt.action)}
                disabled={isPdf && !dashboard}
                className={`w-full flex items-center gap-3 p-3 rounded-lg border text-left transition-all ${
                  done
                    ? "border-primary/60 bg-primary/10 text-primary"
                    : isPdf
                    ? "border-primary/30 hover:border-primary/60 hover:bg-primary/5"
                    : "border-border hover:border-primary/40 hover:bg-accent/30"
                } disabled:opacity-40`}
              >
                <div className={`shrink-0 w-8 h-8 rounded-md flex items-center justify-center ${
                  done ? "bg-primary/20" : isPdf ? "bg-primary/10" : "bg-muted"
                }`}>
                  {done ? (
                    <Download className="w-4 h-4 text-primary" />
                  ) : (
                    <Icon className={`w-4 h-4 ${isPdf ? "text-primary" : "text-muted-foreground"}`} />
                  )}
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-medium">{opt.label}</span>
                    {opt.badge && !done && (
                      <span className={`text-[9px] font-mono font-bold px-1.5 py-0.5 rounded border ${
                        opt.badge === "PDF"
                          ? "bg-primary/10 text-primary border-primary/30"
                          : "bg-muted text-muted-foreground border-border"
                      }`}>
                        {opt.badge}
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">{opt.description}</div>
                </div>
                {done && (
                  <span className="text-xs font-mono text-primary shrink-0">Downloaded</span>
                )}
              </button>
            );
          })}
        </div>

        <div className="px-5 pb-5 pt-1">
          <p className="text-[10px] text-muted-foreground font-mono text-center">
            PDF · CSV format · UTF-8 · timestamps in ISO 8601
          </p>
        </div>
      </div>
    </div>
  );
}
