import { useEffect, useRef, useState } from "react";
import { useLocation } from "wouter";
import { useListBins } from "@workspace/api-client-react";
import type { ListBinsResponseItem } from "@workspace/api-client-react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const STATUS_COLORS = {
  ok: { fill: "#10b981", border: "#065f46", label: "OK" },
  warning: { fill: "#f59e0b", border: "#92400e", label: "Warning" },
  critical: { fill: "#ef4444", border: "#7f1d1d", label: "Critical" },
};

function makePinIcon(status: "ok" | "warning" | "critical", level: number) {
  const { fill, border } = STATUS_COLORS[status];
  const svg = `
    <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44">
      <path d="M18 2C10.27 2 4 8.27 4 16c0 10.5 14 26 14 26S32 26.5 32 16C32 8.27 25.73 2 18 2z"
        fill="${fill}" stroke="${border}" stroke-width="2"/>
      <circle cx="18" cy="16" r="9" fill="white" opacity="0.92"/>
      <text x="18" y="20" text-anchor="middle" font-size="9" font-weight="700"
        font-family="Space Mono, monospace" fill="${border}">${Math.round(level)}%</text>
    </svg>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -44],
  });
}

function makePulseIcon(status: "ok" | "warning" | "critical", level: number) {
  const { fill, border } = STATUS_COLORS[status];
  const pulse = status === "critical" ? `
    <div style="position:absolute;inset:-6px;border-radius:50%;background:${fill};opacity:0.25;animation:pulse 1.5s ease-in-out infinite;"></div>` : "";
  const svg = `
    <div style="position:relative;width:36px;height:44px;">
      ${pulse}
      <svg xmlns="http://www.w3.org/2000/svg" width="36" height="44" viewBox="0 0 36 44" style="position:relative;">
        <path d="M18 2C10.27 2 4 8.27 4 16c0 10.5 14 26 14 26S32 26.5 32 16C32 8.27 25.73 2 18 2z"
          fill="${fill}" stroke="${border}" stroke-width="2"/>
        <circle cx="18" cy="16" r="9" fill="white" opacity="0.92"/>
        <text x="18" y="20" text-anchor="middle" font-size="9" font-weight="700"
          font-family="Space Mono, monospace" fill="${border}">${Math.round(level)}%</text>
      </svg>
    </div>`;
  return L.divIcon({
    html: svg,
    className: "",
    iconSize: [36, 44],
    iconAnchor: [18, 44],
    popupAnchor: [0, -50],
  });
}

const ZONES = ["All Zones", "Downtown", "Midtown", "Uptown", "Eastside"];

export default function MapPage() {
  const mapRef = useRef<L.Map | null>(null);
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const markersRef = useRef<Map<number, L.Marker>>(new Map());
  const [selectedBin, setSelectedBin] = useState<ListBinsResponseItem | null>(null);
  const [zoneFilter, setZoneFilter] = useState("All Zones");
  const [, navigate] = useLocation();

  const { data: bins = [] } = useListBins();

  const filteredBins = zoneFilter === "All Zones"
    ? bins
    : bins.filter((b) => b.zone === zoneFilter);

  const stats = {
    ok: bins.filter((b) => b.status === "ok").length,
    warning: bins.filter((b) => b.status === "warning").length,
    critical: bins.filter((b) => b.status === "critical").length,
  };

  useEffect(() => {
    if (!mapContainerRef.current || mapRef.current) return;

    const map = L.map(mapContainerRef.current, {
      center: [40.752, -73.983],
      zoom: 13,
      zoomControl: true,
    });

    L.tileLayer(
      "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png",
      {
        attribution: "&copy; OpenStreetMap &copy; CARTO",
        subdomains: "abcd",
        maxZoom: 19,
      }
    ).addTo(map);

    mapRef.current = map;
    return () => {
      map.remove();
      mapRef.current = null;
      markersRef.current.clear();
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || bins.length === 0) return;

    const existingIds = new Set(markersRef.current.keys());

    for (const bin of bins) {
      existingIds.delete(bin.id);
      const status = bin.status as "ok" | "warning" | "critical";
      const icon = makePulseIcon(status, bin.level);

      if (markersRef.current.has(bin.id)) {
        const marker = markersRef.current.get(bin.id)!;
        marker.setIcon(icon);
        marker.setLatLng([bin.lat, bin.lng]);
      } else {
        const marker = L.marker([bin.lat, bin.lng], { icon })
          .addTo(map)
          .on("click", () => setSelectedBin(bin));
        markersRef.current.set(bin.id, marker);
      }
    }

    for (const staleId of existingIds) {
      const marker = markersRef.current.get(staleId);
      if (marker) {
        marker.remove();
        markersRef.current.delete(staleId);
      }
    }
  }, [bins]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || filteredBins.length === 0) return;
    const lats = filteredBins.map((b) => b.lat);
    const lngs = filteredBins.map((b) => b.lng);
    const bounds = L.latLngBounds(
      [Math.min(...lats) - 0.005, Math.min(...lngs) - 0.01],
      [Math.max(...lats) + 0.005, Math.max(...lngs) + 0.01]
    );
    map.fitBounds(bounds, { padding: [40, 40] });
  }, [zoneFilter]);

  function focusBin(bin: ListBinsResponseItem) {
    setSelectedBin(bin);
    mapRef.current?.setView([bin.lat, bin.lng], 16, { animate: true });
    markersRef.current.get(bin.id)?.openPopup();
  }

  return (
    <div className="flex h-[calc(100vh-56px)] overflow-hidden">
      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); opacity: 0.25; }
          50% { transform: scale(1.6); opacity: 0.1; }
        }
        .leaflet-popup-content-wrapper {
          background: #0d1f1a;
          border: 1px solid #1a3d30;
          border-radius: 6px;
          color: #e2f5ee;
          font-family: 'Space Mono', monospace;
          font-size: 12px;
          box-shadow: 0 4px 20px rgba(0,0,0,0.5);
        }
        .leaflet-popup-tip { background: #0d1f1a; }
        .leaflet-popup-close-button { color: #6b9e87 !important; }
      `}</style>

      <aside className="w-72 border-r border-border bg-card flex flex-col shrink-0 overflow-hidden">
        <div className="p-4 border-b border-border">
          <div className="font-mono text-xs text-muted-foreground uppercase tracking-widest mb-2">Network Map</div>
          <div className="flex gap-2 mb-3">
            {(["ok", "warning", "critical"] as const).map((s) => (
              <div key={s} className="flex-1 rounded p-2 text-center" style={{ background: STATUS_COLORS[s].fill + "22", border: `1px solid ${STATUS_COLORS[s].fill}44` }}>
                <div className="font-mono font-bold text-base" style={{ color: STATUS_COLORS[s].fill }}>{stats[s]}</div>
                <div className="text-xs text-muted-foreground capitalize">{STATUS_COLORS[s].label}</div>
              </div>
            ))}
          </div>
          <select
            className="w-full bg-background border border-border rounded px-2 py-1.5 text-sm font-mono text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
            value={zoneFilter}
            onChange={(e) => setZoneFilter(e.target.value)}
          >
            {ZONES.map((z) => <option key={z}>{z}</option>)}
          </select>
        </div>

        <div className="flex-1 overflow-y-auto">
          {filteredBins
            .sort((a, b) => b.level - a.level)
            .map((bin) => {
              const status = bin.status as "ok" | "warning" | "critical";
              const { fill } = STATUS_COLORS[status];
              const isSelected = selectedBin?.id === bin.id;
              return (
                <button
                  key={bin.id}
                  onClick={() => focusBin(bin)}
                  className={`w-full text-left px-4 py-3 border-b border-border/50 transition-colors ${isSelected ? "bg-primary/10 border-l-2 border-l-primary" : "hover:bg-accent/30"}`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-mono text-sm font-medium">{bin.name}</span>
                    <span className="font-mono text-xs font-bold" style={{ color: fill }}>{Math.round(bin.level)}%</span>
                  </div>
                  <div className="text-xs text-muted-foreground mb-1.5">{bin.zone} · {bin.address}</div>
                  <div className="h-1.5 rounded-full bg-muted overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{ width: `${bin.level}%`, background: fill }}
                    />
                  </div>
                </button>
              );
            })}
        </div>

        {selectedBin && (() => {
          const status = selectedBin.status as "ok" | "warning" | "critical";
          const { fill, label } = STATUS_COLORS[status];
          return (
            <div className="border-t border-border p-4 bg-card/80">
              <div className="flex items-start justify-between mb-2">
                <div>
                  <div className="font-mono font-bold text-sm">{selectedBin.name}</div>
                  <div className="text-xs text-muted-foreground">{selectedBin.sensorId}</div>
                </div>
                <span className="text-xs font-mono px-2 py-0.5 rounded-full font-bold" style={{ background: fill + "22", color: fill, border: `1px solid ${fill}55` }}>{label}</span>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs mb-3">
                <div className="bg-background rounded p-2">
                  <div className="text-muted-foreground">Fill Level</div>
                  <div className="font-mono font-bold mt-0.5" style={{ color: fill }}>{Math.round(selectedBin.level)}%</div>
                </div>
                <div className="bg-background rounded p-2">
                  <div className="text-muted-foreground">Capacity</div>
                  <div className="font-mono font-bold mt-0.5">{selectedBin.capacity}L</div>
                </div>
                <div className="bg-background rounded p-2">
                  <div className="text-muted-foreground">Battery</div>
                  <div className="font-mono font-bold mt-0.5">{Math.round(selectedBin.batteryLevel)}%</div>
                </div>
                <div className="bg-background rounded p-2">
                  <div className="text-muted-foreground">Zone</div>
                  <div className="font-mono font-bold mt-0.5">{selectedBin.zone}</div>
                </div>
              </div>
              <button
                onClick={() => navigate(`/bins/${selectedBin.id}`)}
                className="w-full text-xs font-mono py-1.5 rounded border border-primary/40 text-primary hover:bg-primary/10 transition-colors"
              >
                View Full Detail
              </button>
            </div>
          );
        })()}
      </aside>

      <div className="flex-1 relative">
        <div ref={mapContainerRef} className="w-full h-full" />

        <div className="absolute top-3 right-3 z-[1000] bg-card/90 backdrop-blur border border-border rounded-lg px-3 py-2 font-mono text-xs space-y-1.5">
          <div className="text-muted-foreground uppercase tracking-widest text-[10px] mb-1">Legend</div>
          {(["ok", "warning", "critical"] as const).map((s) => (
            <div key={s} className="flex items-center gap-2">
              <div className="w-3 h-3 rounded-full shrink-0" style={{ background: STATUS_COLORS[s].fill }} />
              <span className="text-foreground/80">{STATUS_COLORS[s].label}</span>
            </div>
          ))}
          <div className="border-t border-border pt-1.5 mt-1">
            <div className="text-muted-foreground text-[10px]">{bins.length} bins · live</div>
          </div>
        </div>
      </div>
    </div>
  );
}
