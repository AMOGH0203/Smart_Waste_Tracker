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
