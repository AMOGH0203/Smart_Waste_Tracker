import { useGetBin, useGetBinHistory, useCollectBin } from "@workspace/api-client-react";
import { useRoute } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from "recharts";
import { ArrowLeft, Battery, MapPin, Trash2, CheckCircle2, Activity, ShieldAlert } from "lucide-react";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import {
  getGetBinQueryKey,
  getGetBinHistoryQueryKey,
  getListBinsQueryKey,
  getGetBinStatsQueryKey,
  getGetDashboardQueryKey,
} from "@workspace/api-client-react";
import { toast } from "sonner";

export default function BinDetail() {
  const [, params] = useRoute("/bins/:id");
  const binId = parseInt(params?.id || "0", 10);
  const queryClient = useQueryClient();

  const { data: bin, isLoading: binLoading } = useGetBin(binId, {
    query: { enabled: !!binId, queryKey: getGetBinQueryKey(binId) }
  });
  
  const { data: history, isLoading: historyLoading } = useGetBinHistory(binId, {
    query: { enabled: !!binId, queryKey: getGetBinHistoryQueryKey(binId) }
  });

  const collectMutation = useCollectBin({
    mutation: {
      onSuccess: (updatedBin) => {
        queryClient.setQueryData(getGetBinQueryKey(binId), updatedBin);
        queryClient.invalidateQueries({ queryKey: getGetBinHistoryQueryKey(binId) });
        queryClient.invalidateQueries({ queryKey: getListBinsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetBinStatsQueryKey() });
        queryClient.invalidateQueries({ queryKey: getGetDashboardQueryKey() });
        toast.success(`${updatedBin.name} collected — reset to 0%`, { duration: 4000 });
      },
      onError: () => {
        toast.error("Failed to mark bin as collected");
      }
    }
  });

  if (binLoading || !bin) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-8 w-64" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-[400px] md:col-span-1" />
          <Skeleton className="h-[400px] md:col-span-2" />
        </div>
      </div>
    );
  }

  const formattedHistory = history?.map(h => ({
    ...h,
    time: new Date(h.recordedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
  })) || [];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/bins">
            <Button variant="outline" size="icon" className="h-8 w-8">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold font-sans tracking-tight text-primary flex items-center gap-3">
              {bin.name}
              <Badge variant={
                bin.status === 'critical' ? 'destructive' : 
                bin.status === 'warning' ? 'default' : 'secondary'
              } className={
                bin.status === 'warning' ? 'bg-chart-2 text-white' : ''
              }>
                {bin.status.toUpperCase()}
              </Badge>
            </h1>
            <p className="text-muted-foreground font-mono text-sm flex items-center gap-2 mt-1">
              <MapPin className="h-3 w-3" />
              {bin.address} • {bin.zone}
            </p>
          </div>
        </div>
        <Button 
          onClick={() => collectMutation.mutate({ id: bin.id })}
          disabled={collectMutation.isPending || bin.level < 5}
          className="gap-2 font-mono"
        >
          <CheckCircle2 className="h-4 w-4" />
          Mark Collected
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="space-y-6">
          <Card className="border-card-border">
            <CardHeader>
              <CardTitle className="text-base font-mono">Current Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div>
                <div className="flex justify-between text-sm mb-2 font-mono">
                  <span className="text-muted-foreground">Fill Level</span>
                  <span className={
                    bin.level > 90 ? 'text-destructive font-bold text-xl' : 
                    bin.level > 70 ? 'text-chart-2 font-bold text-xl' : 'text-primary font-bold text-xl'
                  }>{bin.level}%</span>
                </div>
                <div className="h-4 w-full bg-secondary rounded-full overflow-hidden">
                  <div 
                    className={`h-full transition-all duration-1000 ${
                      bin.level > 90 ? 'bg-destructive' : 
                      bin.level > 70 ? 'bg-chart-2' : 'bg-primary'
                    }`}
                    style={{ width: `${bin.level}%` }}
                  />
                </div>
                <div className="text-xs text-muted-foreground mt-2 text-right font-mono">
                  {Math.round((bin.level / 100) * bin.capacity)}L / {bin.capacity}L Used
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 pt-4 border-t">
                <div>
                  <div className="text-xs text-muted-foreground font-mono flex items-center gap-1 mb-1">
                    <Battery className="h-3 w-3" /> Battery
                  </div>
                  <div className="font-mono text-lg">
                    <span className={bin.batteryLevel < 20 ? 'text-destructive' : ''}>{bin.batteryLevel}%</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-muted-foreground font-mono flex items-center gap-1 mb-1">
                    <Activity className="h-3 w-3" /> Last Update
                  </div>
                  <div className="font-mono text-sm mt-1">
                    {new Date(bin.lastUpdated).toLocaleTimeString()}
                  </div>
                </div>
                <div className="col-span-2">
                  <div className="text-xs text-muted-foreground font-mono flex items-center gap-1 mb-1">
                    <ShieldAlert className="h-3 w-3" /> Sensor ID
                  </div>
                  <div className="font-mono text-sm bg-secondary p-2 rounded text-center">
                    {bin.sensorId}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="lg:col-span-2 border-card-border flex flex-col">
          <CardHeader>
            <CardTitle className="text-base font-mono">Fill Level History (24h)</CardTitle>
            <CardDescription>Sensor readings recorded sequentially</CardDescription>
          </CardHeader>
          <CardContent className="flex-1">
            {historyLoading ? (
              <div className="h-[300px] flex items-center justify-center">
                <Activity className="h-8 w-8 text-primary animate-pulse" />
              </div>
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={formattedHistory} margin={{ top: 5, right: 20, left: -20, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--border))" />
                    <XAxis 
                      dataKey="time" 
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
                      domain={[0, 100]}
                      tickFormatter={(value) => `${value}%`}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--card-foreground))', fontFamily: 'monospace' }}
                      itemStyle={{ color: 'hsl(var(--primary))' }}
                      labelStyle={{ color: 'hsl(var(--muted-foreground))' }}
                    />
                    <Line 
                      type="stepAfter" 
                      dataKey="level" 
                      stroke="hsl(var(--primary))" 
                      strokeWidth={3}
                      dot={false}
                      activeDot={{ r: 6, fill: "hsl(var(--primary))" }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
