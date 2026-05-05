import { useGetDashboard, getGetDashboardQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { AlertCircle, Trash2, Route as RouteIcon, TrendingUp } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { Badge } from "@/components/ui/badge";
import { OverflowWarnings } from "@/components/overflow-warnings";
import { ZoneSuggestions } from "@/components/zone-suggestions";
import { NetworkHealthScore } from "@/components/network-health-score";
import { CollectionWindow } from "@/components/collection-window";

export default function Dashboard() {
  const { data: dashboard, isLoading } = useGetDashboard();

  if (isLoading || !dashboard) {
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold font-sans tracking-tight text-primary">System Overview</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Fetching live telemetry...</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-32" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-96 lg:col-span-2" />
          <Skeleton className="h-96" />
        </div>
      </div>
    );
  }

  const { binStats, recentAlerts, activeRoutes, pendingRoutes, zones, fillRateTrend } = dashboard;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold font-sans tracking-tight text-primary">System Overview</h1>
        <p className="text-muted-foreground font-mono text-sm mt-1">Live network telemetry & operations</p>
      </div>

      <CollectionWindow />

      <ZoneSuggestions />

      <NetworkHealthScore />

      <OverflowWarnings />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="bg-card border-card-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground font-mono">Total Capacity</CardTitle>
            <Trash2 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{binStats.averageLevel.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground mt-1 font-mono">Avg fill across {binStats.total} bins</p>
            <div className="mt-3 h-2 w-full bg-secondary rounded-full overflow-hidden">
              <div 
                className="h-full bg-primary" 
                style={{ width: `${binStats.averageLevel}%` }}
              />
            </div>
          </CardContent>
        </Card>

        <Card className="bg-card border-card-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground font-mono">Critical Bins</CardTitle>
            <AlertCircle className="h-4 w-4 text-destructive" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-destructive">{binStats.critical}</div>
            <p className="text-xs text-muted-foreground mt-1 font-mono">Requiring immediate collection</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-card-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground font-mono">Active Routes</CardTitle>
            <RouteIcon className="h-4 w-4 text-chart-2" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-chart-2">{activeRoutes}</div>
            <p className="text-xs text-muted-foreground mt-1 font-mono">{pendingRoutes} pending dispatch</p>
          </CardContent>
        </Card>

        <Card className="bg-card border-card-border">
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground font-mono">Daily Collection</CardTitle>
            <TrendingUp className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-primary">{binStats.collectedToday}</div>
            <p className="text-xs text-muted-foreground mt-1 font-mono">Bins cleared today</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card className="lg:col-span-2 border-card-border">
          <CardHeader>
            <CardTitle className="font-mono text-sm tracking-tight">Network Fill Trend (24h)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={fillRateTrend} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="fillGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                  <XAxis 
                    dataKey="hour" 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12} 
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis 
                    stroke="hsl(var(--muted-foreground))" 
                    fontSize={12}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(value) => `${value}%`}
                  />
                  <Tooltip 
                    contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--card-foreground))' }}
                    itemStyle={{ color: 'hsl(var(--primary))' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="averageLevel" 
                    stroke="hsl(var(--primary))" 
                    fillOpacity={1} 
                    fill="url(#fillGradient)" 
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="border-card-border flex flex-col">
          <CardHeader>
            <CardTitle className="font-mono text-sm tracking-tight flex items-center justify-between">
              Priority Alerts
              <Badge variant="destructive" className="ml-2 font-mono">{recentAlerts.length}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-y-auto">
            <div className="space-y-4">
              {recentAlerts.length === 0 ? (
                <div className="text-center text-muted-foreground py-8 font-mono text-sm">
                  No active alerts
                </div>
              ) : (
                recentAlerts.map(alert => (
                  <div key={alert.id} className="flex items-start gap-3 border-b border-border/50 pb-3 last:border-0 last:pb-0">
                    <div className={`mt-0.5 w-2 h-2 rounded-full shrink-0 ${
                      alert.severity === 'critical' ? 'bg-destructive' :
                      alert.severity === 'warning' ? 'bg-chart-2' : 'bg-primary'
                    }`} />
                    <div>
                      <div className="text-sm font-medium leading-none mb-1">{alert.message}</div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                        <span>{alert.binName}</span>
                        <span>•</span>
                        <span>{alert.binZone}</span>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>

      <Card className="border-card-border">
        <CardHeader>
          <CardTitle className="font-mono text-sm tracking-tight">Zone Status Matrix</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {zones.map(zone => (
              <div key={zone.zone} className="bg-secondary/50 rounded-lg p-4 border border-border/50">
                <div className="font-medium mb-2">{zone.zone}</div>
                <div className="grid grid-cols-2 gap-2 text-sm font-mono">
                  <div>
                    <div className="text-muted-foreground text-xs">Fill Level</div>
                    <div className={zone.averageLevel > 80 ? 'text-destructive font-bold' : zone.averageLevel > 60 ? 'text-chart-2 font-bold' : 'text-primary font-bold'}>
                      {zone.averageLevel.toFixed(1)}%
                    </div>
                  </div>
                  <div>
                    <div className="text-muted-foreground text-xs">Critical</div>
                    <div className={zone.criticalBins > 0 ? 'text-destructive font-bold' : ''}>
                      {zone.criticalBins} / {zone.totalBins}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
