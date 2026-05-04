import { useState } from "react";
import { Link, useLocation } from "wouter";
import { LayoutDashboard, Trash2, BellRing, Route as RouteIcon, Map, Download, Smartphone } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { ExportDialog } from "./export-dialog";

export function Sidebar() {
  const [location] = useLocation();
  const [exportOpen, setExportOpen] = useState(false);

  const navItems = [
    { href: "/", label: "Dashboard", icon: LayoutDashboard },
    { href: "/bins", label: "Bins", icon: Trash2 },
    { href: "/map", label: "Map", icon: Map },
    { href: "/alerts", label: "Alerts", icon: BellRing },
    { href: "/routes", label: "Routes", icon: RouteIcon },
    { href: "/collect", label: "Field View", icon: Smartphone },
  ];

  return (
    <>
      <aside className="w-64 border-r bg-sidebar text-sidebar-foreground flex flex-col h-full sticky top-0">
        <div className="p-4 border-b h-14 flex items-center">
          <div className="font-bold font-mono tracking-tighter text-lg flex items-center gap-2 text-primary">
            <div className="w-6 h-6 bg-primary rounded-sm flex items-center justify-center">
              <Trash2 className="w-4 h-4 text-primary-foreground" />
            </div>
            SYS:WASTE
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {navItems.map((item) => {
            const isActive = location === item.href || (item.href !== "/" && location.startsWith(item.href));
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors ${
                  isActive
                    ? "bg-sidebar-primary text-sidebar-primary-foreground font-medium"
                    : "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground text-muted-foreground"
                }`}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="p-4 border-t space-y-3">
          <button
            onClick={() => setExportOpen(true)}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-md text-sm font-mono transition-colors border border-primary/30 text-primary hover:bg-primary/10 hover:border-primary/60"
          >
            <Download className="w-4 h-4" />
            Export Report
          </button>
          <div className="flex items-center justify-between">
            <div className="text-xs text-muted-foreground font-mono">OP_CONSOLE_v1.0</div>
            <ThemeToggle />
          </div>
        </div>
      </aside>

      {exportOpen && <ExportDialog onClose={() => setExportOpen(false)} />}
    </>
  );
}
