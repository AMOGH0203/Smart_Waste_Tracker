import { useState, useEffect } from "react";
import {
  useListRoutes,
  useCollectBin,
  getListRoutesQueryKey,
  getListBinsQueryKey,
  getGetBinStatsQueryKey,
  getGetDashboardQueryKey,
} from "@workspace/api-client-react";
import type { ListRoutesResponseItem } from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import {
  CheckCircle2,
  Circle,
  ChevronLeft,
  ChevronDown,
  MapPin,
  Clock,
  Navigation,
  Trash2,
  AlertTriangle,
  Battery,
  ArrowLeft,
} from "lucide-react";

const STATUS_COLOR = {
  ok: { text: "text-emerald-400", bg: "bg-emerald-400/15", bar: "#10b981", label: "OK" },
  warning: { text: "text-amber-400", bg: "bg-amber-400/15", bar: "#f59e0b", label: "Warning" },
  critical: { text: "text-red-400", bg: "bg-red-400/15", bar: "#ef4444", label: "Critical" },
};

function FillBar({ level, status }: { level: number; status: string }) {
  const color = STATUS_COLOR[status as keyof typeof STATUS_COLOR]?.bar ?? "#10b981";
  return (
    <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden">
      <motion.div
        className="h-full rounded-full"
        style={{ background: color }}
        initial={{ width: 0 }}
        animate={{ width: `${level}%` }}
        transition={{ duration: 0.5, ease: "easeOut" }}
      />
    </div>
  );
}

export default function CollectPage() {
  const [, navigate] = useLocation();
  const queryClient = useQueryClient();
  const { data: routes = [], isLoading } = useListRoutes();
  const [selectedRouteId, setSelectedRouteId] = useState<number | null>(null);
  const [collectedIds, setCollectedIds] = useState<Set<number>>(new Set());
  const [showPicker, setShowPicker] = useState(false);
  const [allDone, setAllDone] = useState(false);

  const collectMutation = useCollectBin({
    mutation: {
      onSuccess: (updatedBin, vars) => {
        setCollectedIds((prev) => {
          const next = new Set(prev);
          next.add(vars.id);
          return next;
        });
        queryClient.invalidateQueries({ queryKey: getListRoutesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getListBinsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetBinStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
      },
    },
  });

  const selectedRoute = routes.find((r) => r.id === selectedRouteId) ?? null;

  useEffect(() => {
    if (routes.length > 0 && selectedRouteId === null) {
      const pending = routes.find((r) => r.status === "pending" || r.status === "in_progress");
      setSelectedRouteId(pending?.id ?? routes[0].id);
    }
  }, [routes, selectedRouteId]);

  useEffect(() => {
    if (selectedRoute && selectedRoute.bins.length > 0) {
      const total = selectedRoute.bins.length;
      const done = selectedRoute.bins.filter((b) => collectedIds.has(b.id)).length;
      if (done === total && done > 0) {
        setAllDone(true);
      }
    }
  }, [collectedIds, selectedRoute]);

  useEffect(() => {
    setCollectedIds(new Set());
    setAllDone(false);
  }, [selectedRouteId]);

  const bins = selectedRoute?.bins ?? [];
  const sortedBins = [...bins].sort((a, b) => b.level - a.level);
  const totalBins = bins.length;
  const doneCount = bins.filter((b) => collectedIds.has(b.id)).length;
  const progressPct = totalBins > 0 ? (doneCount / totalBins) * 100 : 0;

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center space-y-3">
          <div className="w-10 h-10 border-2 border-primary border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-sm font-mono text-muted-foreground">Loading routes...</p>
        </div>
      </div>
    );
  }

  if (routes.length === 0) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <Navigation className="w-12 h-12 text-muted-foreground mb-4" />
        <h2 className="font-mono font-bold text-lg mb-2">No Routes Available</h2>
        <p className="text-sm text-muted-foreground mb-6">Run route optimization first to generate collection routes.</p>
        <button
          onClick={() => navigate("/routes")}
          className="flex items-center gap-2 px-4 py-2 bg-primary text-primary-foreground rounded-lg font-mono text-sm"
        >
          Go to Routes
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col max-w-lg mx-auto">
      <header className="sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border">
        <div className="flex items-center gap-3 px-4 py-3">
          <button onClick={() => navigate("/")} className="text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="flex-1">
            <div className="font-mono font-bold text-sm text-primary">FIELD COLLECTOR</div>
            <div className="text-xs text-muted-foreground font-mono">SYS:WASTE operations</div>
          </div>
          <div className="text-right">
            <div className="font-mono font-bold text-sm">{doneCount}/{totalBins}</div>
            <div className="text-xs text-muted-foreground">collected</div>
          </div>
        </div>

        <div className="px-4 pb-3">
          <div className="h-2 bg-muted rounded-full overflow-hidden">
            <motion.div
              className="h-full rounded-full bg-primary"
              animate={{ width: `${progressPct}%` }}
              transition={{ duration: 0.4 }}
            />
          </div>
          <div className="flex justify-between text-[10px] font-mono text-muted-foreground mt-1">
            <span>{Math.round(progressPct)}% complete</span>
            <span>{totalBins - doneCount} remaining</span>
          </div>
        </div>
      </header>

      <div className="px-4 pt-4 pb-2">
        <button
          onClick={() => setShowPicker(!showPicker)}
          className="w-full flex items-center justify-between px-3 py-3 bg-card border border-border rounded-xl text-left"
        >
          <div>
            <div className="font-mono font-bold text-sm">{selectedRoute?.name ?? "Select route"}</div>
            {selectedRoute && (
              <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                <span className="flex items-center gap-1"><MapPin className="w-3 h-3" />{selectedRoute.zone}</span>
                <span className="flex items-center gap-1"><Navigation className="w-3 h-3" />{selectedRoute.estimatedDistanceKm} km</span>
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{selectedRoute.estimatedDurationMinutes} min</span>
              </div>
            )}
          </div>
          <ChevronDown className={`w-4 h-4 text-muted-foreground transition-transform ${showPicker ? "rotate-180" : ""}`} />
        </button>

        <AnimatePresence>
          {showPicker && (
            <motion.div
              initial={{ opacity: 0, y: -8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              className="mt-1 bg-card border border-border rounded-xl overflow-hidden"
            >
              {routes.map((r) => (
                <button
                  key={r.id}
                  onClick={() => { setSelectedRouteId(r.id); setShowPicker(false); }}
                  className={`w-full text-left px-4 py-3 border-b border-border/50 last:border-0 transition-colors ${selectedRouteId === r.id ? "bg-primary/10" : "hover:bg-accent/30"}`}
                >
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="font-mono text-sm font-medium">{r.name}</div>
                      <div className="text-xs text-muted-foreground">{r.bins.length} bins · {r.estimatedDistanceKm} km</div>
                    </div>
                    <RouteStatusBadge status={r.status} />
                  </div>
                </button>
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="flex-1 px-4 pb-6 space-y-3">
        <AnimatePresence mode="wait">
          {allDone ? (
            <motion.div
              key="done"
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="flex flex-col items-center justify-center py-16 text-center"
            >
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: "spring", stiffness: 200, damping: 15 }}
              >
                <CheckCircle2 className="w-20 h-20 text-primary mb-4" />
              </motion.div>
              <h2 className="font-mono font-bold text-xl mb-2">Route Complete</h2>
              <p className="text-muted-foreground text-sm mb-6">All {totalBins} bins collected successfully.</p>
              <button
                onClick={() => navigate("/routes")}
                className="flex items-center gap-2 px-5 py-3 bg-primary text-primary-foreground rounded-xl font-mono text-sm font-bold"
              >
                Back to Routes
              </button>
            </motion.div>
          ) : (
            <motion.div key="list" className="space-y-3 pt-1">
              {sortedBins.map((bin, i) => {
                const isCollected = collectedIds.has(bin.id);
                const status = bin.status as keyof typeof STATUS_COLOR;
                const colors = STATUS_COLOR[status] ?? STATUS_COLOR.ok;
                const isPending = collectMutation.isPending && collectMutation.variables?.id === bin.id;

                return (
                  <motion.div
                    key={bin.id}
                    layout
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: isCollected ? 0.5 : 1, y: 0 }}
                    transition={{ delay: i * 0.04 }}
                    className={`bg-card border rounded-2xl overflow-hidden transition-all ${
                      isCollected
                        ? "border-primary/30"
                        : status === "critical"
                        ? "border-red-500/40"
                        : status === "warning"
                        ? "border-amber-500/30"
                        : "border-border"
                    }`}
                  >
                    <div className="p-4">
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 mb-0.5">
                            {isCollected ? (
                              <CheckCircle2 className="w-4 h-4 text-primary shrink-0" />
                            ) : (
                              <Circle className="w-4 h-4 text-muted-foreground shrink-0" />
                            )}
                            <span className="font-mono font-bold text-sm">{bin.name}</span>
                            {!isCollected && status !== "ok" && (
                              <AlertTriangle className={`w-3.5 h-3.5 shrink-0 ${colors.text}`} />
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground ml-6">{bin.address}</div>
                          <div className="text-xs text-muted-foreground ml-6">{bin.zone}</div>
                        </div>
                        <div className="text-right shrink-0">
                          <div className={`text-xl font-mono font-bold ${isCollected ? "text-primary" : colors.text}`}>
                            {isCollected ? "0%" : `${Math.round(bin.level)}%`}
                          </div>
                          <div className={`text-[10px] font-mono px-1.5 py-0.5 rounded ${colors.bg} ${colors.text}`}>
                            {isCollected ? "Collected" : colors.label}
                          </div>
                        </div>
                      </div>

                      {!isCollected && (
                        <FillBar level={bin.level} status={bin.status} />
                      )}

                      <div className="flex items-center justify-between mt-3">
                        <div className="flex items-center gap-3 text-xs text-muted-foreground font-mono">
                          <span className="flex items-center gap-1">
                            <Trash2 className="w-3 h-3" />{bin.capacity}L
                          </span>
                          <span className="flex items-center gap-1">
                            <Battery className="w-3 h-3" />{Math.round(bin.batteryLevel)}%
                          </span>
                          <span className="text-[10px] opacity-70">{bin.sensorId}</span>
                        </div>

                        {!isCollected && (
                          <button
                            onClick={() => collectMutation.mutate({ id: bin.id })}
                            disabled={isPending}
                            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-mono font-bold transition-all ${
                              status === "critical"
                                ? "bg-red-500/20 text-red-300 border border-red-500/40 hover:bg-red-500/30 active:scale-95"
                                : "bg-primary/15 text-primary border border-primary/30 hover:bg-primary/25 active:scale-95"
                            } disabled:opacity-50`}
                          >
                            {isPending ? (
                              <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
                            ) : (
                              <CheckCircle2 className="w-4 h-4" />
                            )}
                            {isPending ? "Collecting..." : "Collected"}
                          </button>
                        )}

                        {isCollected && (
                          <div className="flex items-center gap-1.5 text-xs font-mono text-primary">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            Done
                          </div>
                        )}
                      </div>
                    </div>
                  </motion.div>
                );
              })}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function RouteStatusBadge({ status }: { status: string }) {
  const map = {
    pending: "bg-amber-500/15 text-amber-400 border-amber-500/30",
    in_progress: "bg-primary/15 text-primary border-primary/30",
    completed: "bg-emerald-500/15 text-emerald-400 border-emerald-500/30",
  };
  const cls = map[status as keyof typeof map] ?? map.pending;
  return (
    <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${cls}`}>
      {status.replace("_", " ")}
    </span>
  );
}
