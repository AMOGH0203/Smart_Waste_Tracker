import { useMemo } from "react";
import { motion } from "framer-motion";
import { useListBins, useListAlerts } from "@workspace/api-client-react";
import type { ListBinsResponseItem, ListAlertsResponseItem } from "@workspace/api-client-react";
import { ShieldCheck, Gauge } from "lucide-react";

interface Factor {
  label: string;
  score: number;
  raw: string;
  weight: number;
  color: string;
}

interface HealthResult {
  score: number;
  grade: "OPTIMAL" | "HEALTHY" | "DEGRADED" | "CRITICAL" | "FAILING";
  factors: Factor[];
}

function computeHealth(
  bins: ListBinsResponseItem[],
  alerts: ListAlertsResponseItem[]
): HealthResult {
  if (bins.length === 0) {
    return {
      score: 100,
      grade: "OPTIMAL",
      factors: [],
    };
  }

  const total = bins.length;
  const avgFill = bins.reduce((s, b) => s + b.level, 0) / total;
  const criticalCount = bins.filter((b) => b.status === "critical").length;
  const overflowCount = bins.filter((b) => b.level >= 99).length;
  const lowBatteryCount = bins.filter((b) => b.batteryLevel < 20).length;
  const unackedAlerts = alerts.filter((a) => !a.acknowledged).length;

  const fillPenalty = (avgFill / 100) * 35;
  const criticalPenalty = (criticalCount / total) * 30;
  const alertPenalty = Math.min(unackedAlerts / Math.max(total, 1), 1) * 20;
  const batteryPenalty = (lowBatteryCount / total) * 15;

  const score = Math.round(
    Math.max(0, Math.min(100, 100 - fillPenalty - criticalPenalty - alertPenalty - batteryPenalty))
  );

  const grade: HealthResult["grade"] =
    score >= 90 ? "OPTIMAL"
    : score >= 75 ? "HEALTHY"
    : score >= 55 ? "DEGRADED"
    : score >= 35 ? "CRITICAL"
    : "FAILING";

  const factors: Factor[] = [
    {
      label: "Fill Level",
      score: Math.round(100 - fillPenalty / 35 * 100),
      raw: `${avgFill.toFixed(1)}% avg`,
      weight: 35,
      color: avgFill > 80 ? "#ef4444" : avgFill > 60 ? "#f59e0b" : "#10b981",
    },
    {
      label: "Critical Bins",
      score: Math.round(100 - criticalPenalty / 30 * 100),
      raw: `${criticalCount} of ${total}`,
      weight: 30,
      color: criticalCount > total * 0.4 ? "#ef4444" : criticalCount > total * 0.15 ? "#f59e0b" : "#10b981",
    },
    {
      label: "Alert Backlog",
      score: Math.round(100 - alertPenalty / 20 * 100),
      raw: `${unackedAlerts} unacked`,
      weight: 20,
      color: unackedAlerts > total ? "#ef4444" : unackedAlerts > total * 0.3 ? "#f59e0b" : "#10b981",
    },
    {
      label: "Battery Health",
      score: Math.round(100 - batteryPenalty / 15 * 100),
      raw: `${lowBatteryCount} low`,
      weight: 15,
      color: lowBatteryCount > total * 0.3 ? "#ef4444" : lowBatteryCount > 0 ? "#f59e0b" : "#10b981",
    },
  ];

  return { score, grade, factors };
}

function gradeColor(grade: HealthResult["grade"]): string {
  switch (grade) {
    case "OPTIMAL": return "#10b981";
    case "HEALTHY": return "#0f766e";
    case "DEGRADED": return "#f59e0b";
    case "CRITICAL": return "#f97316";
    case "FAILING": return "#ef4444";
  }
}

function gradeTextClass(grade: HealthResult["grade"]): string {
  switch (grade) {
    case "OPTIMAL": return "text-emerald-400";
    case "HEALTHY": return "text-teal-400";
    case "DEGRADED": return "text-amber-400";
    case "CRITICAL": return "text-orange-400";
    case "FAILING": return "text-red-400";
  }
}

function GaugeSVG({ score, color }: { score: number; color: string }) {
  const cx = 100, cy = 95, r = 70;
  const strokeW = 14;

  function arcPath(s: number): string | null {
    if (s < 0.5) return null;
    const clamped = Math.min(s, 99.9);
    const angleDeg = 180 - clamped * 1.8;
    const angleRad = (angleDeg * Math.PI) / 180;
    const ex = cx + r * Math.cos(angleRad);
    const ey = cy - r * Math.sin(angleRad);
    return `M ${cx - r} ${cy} A ${r} ${r} 0 0 0 ${ex.toFixed(3)} ${ey.toFixed(3)}`;
  }

  const trackPath = `M ${cx - r} ${cy} A ${r} ${r} 0 0 0 ${cx + r - 0.01} ${cy - 0.01}`;
  const scorePath = arcPath(score);

  return (
    <svg viewBox="0 0 200 115" className="w-full max-w-[200px]">
      <path
        d={trackPath}
        fill="none"
        stroke="rgba(255,255,255,0.07)"
        strokeWidth={strokeW}
        strokeLinecap="round"
      />
      {scorePath && (
        <motion.path
          d={scorePath}
          fill="none"
          stroke={color}
          strokeWidth={strokeW}
          strokeLinecap="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.2, ease: "easeOut" }}
        />
      )}
      <text
        x={cx}
        y={cy + 4}
        textAnchor="middle"
        fontSize="32"
        fontWeight="bold"
        fontFamily="'Space Mono', monospace"
        fill={color}
      >
        {score}
      </text>
      <text
        x={cx}
        y={cy + 22}
        textAnchor="middle"
        fontSize="9.5"
        fontFamily="'Space Mono', monospace"
        fill="rgba(255,255,255,0.4)"
        letterSpacing="1.5"
      >
        OUT OF 100
      </text>
      <text x={cx - r + 4} y={cy + 20} fontSize="8.5" fontFamily="monospace" fill="rgba(255,255,255,0.3)">0</text>
      <text x={cx + r - 14} y={cy + 20} fontSize="8.5" fontFamily="monospace" fill="rgba(255,255,255,0.3)">100</text>
    </svg>
  );
}

function FactorBar({ factor, animate }: { factor: Factor; animate: boolean }) {
  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between text-[11px]">
        <span className="font-mono text-muted-foreground">{factor.label}</span>
        <div className="flex items-center gap-2">
          <span className="text-muted-foreground/60">{factor.raw}</span>
          <span className="font-mono font-bold tabular-nums" style={{ color: factor.color }}>
            {factor.score}
          </span>
        </div>
      </div>
      <div className="h-1.5 bg-white/6 rounded-full overflow-hidden">
        <motion.div
          className="h-full rounded-full"
          style={{ background: factor.color }}
          initial={animate ? { width: 0 } : false}
          animate={{ width: `${factor.score}%` }}
          transition={{ duration: 0.8, ease: "easeOut", delay: 0.3 }}
        />
      </div>
    </div>
  );
}

export function NetworkHealthScore() {
  const { data: bins = [] } = useListBins();
  const { data: alerts = [] } = useListAlerts();

  const health = useMemo(() => computeHealth(bins, alerts), [bins, alerts]);
  const color = gradeColor(health.grade);
  const textClass = gradeTextClass(health.grade);

  return (
    <div className="bg-card border border-border rounded-xl overflow-hidden">
      <div className="flex items-center justify-between px-5 py-3 border-b border-border/60">
        <div className="flex items-center gap-2">
          <Gauge className="w-4 h-4 text-muted-foreground" />
          <span className="font-mono text-sm font-medium tracking-tight">Network Health Score</span>
        </div>
        <div
          className="text-[10px] font-mono font-bold px-2.5 py-1 rounded-full border"
          style={{
            color,
            background: `${color}18`,
            borderColor: `${color}40`,
          }}
        >
          {health.grade}
        </div>
      </div>

      <div className="flex flex-col md:flex-row items-center gap-4 px-5 py-4">
        <div className="shrink-0 flex flex-col items-center w-full md:w-[200px]">
          <GaugeSVG score={health.score} color={color} />
          <p className="text-[11px] text-muted-foreground font-mono text-center mt-1 leading-relaxed max-w-[180px]">
            Composite index across fill levels, alerts, overflow, and battery health
          </p>
        </div>

        <div className="flex-1 w-full space-y-3 md:pl-2">
          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-3.5 h-3.5 shrink-0" style={{ color }} />
            <span className={`text-xs font-mono font-bold ${textClass}`}>
              {health.grade === "OPTIMAL" && "All systems operating within normal parameters"}
              {health.grade === "HEALTHY" && "Fleet operating normally — minor attention suggested"}
              {health.grade === "DEGRADED" && "Several bins require attention — schedule collections"}
              {health.grade === "CRITICAL" && "Multiple zones impacted — immediate dispatching required"}
              {health.grade === "FAILING" && "Network in critical state — emergency response needed"}
            </span>
          </div>

          <div className="space-y-2.5">
            {health.factors.map((f) => (
              <FactorBar key={f.label} factor={f} animate />
            ))}
          </div>

          <div className="pt-1 flex items-center gap-4 text-[10px] font-mono text-muted-foreground/50">
            {health.factors.map((f) => (
              <span key={f.label}>{f.weight}% {f.label.split(" ")[0]}</span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
