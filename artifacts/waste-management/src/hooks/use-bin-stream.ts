import { useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  getListBinsQueryKey,
  getGetBinStatsQueryKey,
  getGetDashboardQueryKey,
  getListAlertsQueryKey,
  getGetBinQueryKey,
} from "@workspace/api-client-react";
import { zoneEventBus } from "@/lib/zone-events";

export function useBinStream() {
  const queryClient = useQueryClient();
  const esRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const es = new EventSource("/api/bins/stream");
    esRef.current = es;

    es.addEventListener("bin-update", (e) => {
      const bin = JSON.parse(e.data);
      queryClient.invalidateQueries({ queryKey: getListBinsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetBinQueryKey(bin.id) });
      queryClient.invalidateQueries({ queryKey: getGetBinStatsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
    });

    es.addEventListener("alert-created", (e) => {
      const alert = JSON.parse(e.data);
      queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() });
      queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });

      if (alert.severity === "critical") {
        toast.error(`Critical: ${alert.binName}`, {
          description: alert.message,
          duration: 6000,
        });
      } else {
        toast.warning(`Warning: ${alert.binName}`, {
          description: alert.message,
          duration: 4000,
        });
      }
    });

    es.addEventListener("zone-critical", (e) => {
      const payload = JSON.parse(e.data);
      zoneEventBus.emit(payload);
      toast.warning(`Auto-Optimize Suggested: ${payload.zone}`, {
        description: `${payload.stuckCount} bins in ${payload.zone} have been at full capacity. New routes recommended.`,
        duration: 12000,
        action: {
          label: "View Dashboard",
          onClick: () => { window.location.hash = ""; window.history.pushState({}, "", "/"); },
        },
      });
    });

    es.addEventListener("window-open", (e) => {
      const payload = JSON.parse(e.data);
      const { criticalCount, warningCount, criticalBins } = payload;
      const total = criticalCount + warningCount;

      const binPreview = criticalBins
        .slice(0, 3)
        .map((b: { name: string }) => b.name)
        .join(", ");
      const overflow = criticalCount > 3 ? ` +${criticalCount - 3} more` : "";

      toast.success("Collection Window Open — 7:00 AM", {
        description: total > 0
          ? `${criticalCount} critical, ${warningCount} warning bins need attention today. ${binPreview}${overflow}`
          : "All bins are within normal levels. Good start to the day.",
        duration: 15_000,
        action: {
          label: "View Bins",
          onClick: () => window.history.pushState({}, "", "/bins"),
        },
      });
    });

    es.addEventListener("window-closing", (e) => {
      const payload = JSON.parse(e.data);
      const { pendingCount } = payload;

      toast.warning("Collection Window Closes in 15 min — 5:00 PM", {
        description: pendingCount > 0
          ? `${pendingCount} bin${pendingCount !== 1 ? "s" : ""} still above normal levels. Complete active routes before 5:00 PM.`
          : "All bins collected. Collection window closes at 5:00 PM — great work today.",
        duration: 20_000,
        action: {
          label: "View Routes",
          onClick: () => window.history.pushState({}, "", "/routes"),
        },
      });
    });

    es.addEventListener("heartbeat", () => {});

    es.onerror = () => {
      es.close();
      setTimeout(() => {
        if (esRef.current === es) {
          esRef.current = new EventSource("/api/bins/stream");
        }
      }, 5000);
    };

    return () => {
      es.close();
      esRef.current = null;
    };
  }, [queryClient]);
}
