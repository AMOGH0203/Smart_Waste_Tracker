import { useState, useEffect } from "react";
import { useListBins } from "@workspace/api-client-react";
import { Link } from "wouter";
import { motion, AnimatePresence } from "framer-motion";
import { ShieldAlert, X, ChevronRight, Clock } from "lucide-react";

const OVERFLOW_THRESHOLD_MIN = 10;

function useNow(intervalMs = 15_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

function formatDuration(ms: number): string {
  const totalMin = Math.floor(ms / 60_000);
  if (totalMin < 60) return `${totalMin}m`;
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

export function OverflowWarnings() {
  const { data: bins = [] } = useListBins();
  const now = useNow(15_000);
  const [dismissed, setDismissed] = useState<Set<number>>(new Set());

  const overflowBins = bins
    .filter((b) => {
      if (dismissed.has(b.id)) return false;
      if (b.level < 99) return false;
      const msAtCapacity = now - new Date(b.lastUpdated).getTime();
      return msAtCapacity >= OVERFLOW_THRESHOLD_MIN * 60_000;
    })
    .map((b) => ({
      ...b,
      msAtCapacity: now - new Date(b.lastUpdated).getTime(),
    }))
    .sort((a, b) => b.msAtCapacity - a.msAtCapacity);

  if (overflowBins.length === 0) return null;

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0, y: -12 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: -12 }}
        className="rounded-xl border border-red-500/40 bg-red-500/8 overflow-hidden"
        style={{ background: "rgba(239,68,68,0.06)" }}
      >
        <div className="flex items-center gap-3 px-4 py-3 border-b border-red-500/20">
          <div className="flex items-center gap-2 flex-1">
            <motion.div
              animate={{ scale: [1, 1.15, 1] }}
              transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
            >
              <ShieldAlert className="w-4 h-4 text-red-400" />
            </motion.div>
            <span className="font-mono font-bold text-sm text-red-400 uppercase tracking-wide">
              Overflow Warning
            </span>
            <span className="font-mono text-xs text-red-400/70 bg-red-500/15 px-2 py-0.5 rounded-full border border-red-500/30">
              {overflowBins.length} bin{overflowBins.length > 1 ? "s" : ""}
            </span>
          </div>
          <Link
            href="/collect"
            className="flex items-center gap-1 text-xs font-mono text-red-300 hover:text-red-200 transition-colors"
          >
            Dispatch now <ChevronRight className="w-3 h-3" />
          </Link>
        </div>

        <div className="divide-y divide-red-500/10">
          {overflowBins.map((bin) => (
            <div key={bin.id} className="flex items-center gap-3 px-4 py-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-0.5">
                  <span className="font-mono font-bold text-sm text-red-300">{bin.name}</span>
                  <span className="text-[10px] font-mono text-muted-foreground">{bin.zone}</span>
                </div>
                <div className="text-xs text-muted-foreground">{bin.address}</div>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                <div className="text-right">
                  <div className="flex items-center gap-1 text-red-400 justify-end">
                    <Clock className="w-3 h-3" />
                    <span className="font-mono font-bold text-sm">
                      {formatDuration(bin.msAtCapacity)}
                    </span>
                  </div>
                  <div className="text-[10px] text-muted-foreground font-mono">at capacity</div>
                </div>

                <button
                  onClick={() =>
                    setDismissed((prev) => {
                      const next = new Set(prev);
                      next.add(bin.id);
                      return next;
                    })
                  }
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  title="Dismiss"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
