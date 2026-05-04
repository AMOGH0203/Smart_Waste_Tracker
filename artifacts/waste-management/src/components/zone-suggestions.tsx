import { useState, useEffect, useCallback } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { motion, AnimatePresence } from "framer-motion";
import { toast } from "sonner";
import {
  useOptimizeRoutes,
  getListRoutesQueryKey,
  getGetDashboardQueryKey,
} from "@workspace/api-client-react";
import { zoneEventBus, type ZoneCriticalPayload } from "@/lib/zone-events";
import { Zap, X, Loader2, MapPin, ChevronRight } from "lucide-react";

interface Suggestion extends ZoneCriticalPayload {
  id: string;
}

export function ZoneSuggestions() {
  const queryClient = useQueryClient();
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [optimizingId, setOptimizingId] = useState<string | null>(null);

  const optimizeMutation = useOptimizeRoutes({
    mutation: {
      onSuccess: (_, __, context) => {
        const id = context as string;
        setSuggestions((prev) => prev.filter((s) => s.id !== id));
        setOptimizingId(null);
        queryClient.invalidateQueries({ queryKey: getListRoutesQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        toast.success("Routes optimized", {
          description: "New collection routes generated for critical zones.",
          duration: 5000,
        });
      },
      onError: (_, __, context) => {
        setOptimizingId(null);
        toast.error("Optimization failed", {
          description: "Could not generate routes. Please try again.",
        });
      },
    },
  });

  useEffect(() => {
    const unsub = zoneEventBus.on((payload) => {
      const id = `${payload.zone}-${payload.triggeredAt}`;
      setSuggestions((prev) => {
        if (prev.some((s) => s.zone === payload.zone)) return prev;
        return [{ ...payload, id }, ...prev];
      });
    });
    return unsub;
  }, []);

  const dismiss = useCallback((id: string) => {
    setSuggestions((prev) => prev.filter((s) => s.id !== id));
  }, []);

  const optimize = useCallback(
    (suggestion: Suggestion) => {
      setOptimizingId(suggestion.id);
      optimizeMutation.mutate(undefined, { onSettled: undefined } as never);
      setSuggestions((prev) => prev.filter((s) => s.id !== suggestion.id));
    },
    [optimizeMutation]
  );

  if (suggestions.length === 0) return null;

  return (
    <div className="space-y-2">
      <AnimatePresence initial={false}>
        {suggestions.map((s) => (
          <motion.div
            key={s.id}
            initial={{ opacity: 0, height: 0, marginBottom: 0 }}
            animate={{ opacity: 1, height: "auto", marginBottom: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
            className="overflow-hidden"
          >
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/6 flex items-start gap-3 px-4 py-3"
              style={{ background: "rgba(245,158,11,0.06)" }}>
              <motion.div
                animate={{ rotate: [0, 15, -15, 0] }}
                transition={{ repeat: Infinity, duration: 3, ease: "easeInOut" }}
                className="mt-0.5 shrink-0"
              >
                <Zap className="w-4 h-4 text-amber-400" />
              </motion.div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="font-mono font-bold text-sm text-amber-300">
                    Auto-Optimize Suggested
                  </span>
                  <span className="text-[10px] font-mono bg-amber-500/15 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/30">
                    {s.zone}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mb-2">
                  <span className="font-mono font-medium text-amber-400/80">{s.stuckCount} bins</span>{" "}
                  in the {s.zone} zone have been at full capacity — a new optimized collection route is recommended.
                </p>
                <div className="flex flex-wrap gap-1 mb-3">
                  {s.bins.slice(0, 4).map((b) => (
                    <span
                      key={b.id}
                      className="flex items-center gap-1 text-[10px] font-mono bg-background/60 border border-border px-2 py-0.5 rounded-full"
                    >
                      <MapPin className="w-2.5 h-2.5 text-amber-400" />
                      {b.name}
                    </span>
                  ))}
                  {s.bins.length > 4 && (
                    <span className="text-[10px] font-mono text-muted-foreground px-1 py-0.5">
                      +{s.bins.length - 4} more
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => optimize(s)}
                    disabled={optimizingId === s.id}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 rounded-lg text-xs font-mono font-bold transition-colors disabled:opacity-50"
                  >
                    {optimizingId === s.id ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Zap className="w-3 h-3" />
                    )}
                    {optimizingId === s.id ? "Optimizing…" : "Run Optimization"}
                    {optimizingId !== s.id && <ChevronRight className="w-3 h-3" />}
                  </button>
                  <button
                    onClick={() => dismiss(s.id)}
                    className="text-xs font-mono text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Dismiss
                  </button>
                </div>
              </div>

              <button
                onClick={() => dismiss(s.id)}
                className="text-muted-foreground hover:text-foreground transition-colors shrink-0"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
