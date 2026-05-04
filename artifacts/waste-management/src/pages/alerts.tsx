import { useState } from "react";
import { useListAlerts, useAcknowledgeAlert, getListAlertsQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, CheckCircle2, Battery, WifiOff, Droplets, MapPin, Clock } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import { toast } from "sonner";
import { Link } from "wouter";

export default function Alerts() {
  const [tab, setTab] = useState<"unacknowledged" | "all">("unacknowledged");
  const queryClient = useQueryClient();

  const { data: alerts, isLoading } = useListAlerts({ 
    acknowledged: tab === "unacknowledged" ? false : undefined 
  });

  const ackMutation = useAcknowledgeAlert({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListAlertsQueryKey() });
        toast.success("Alert acknowledged");
      },
      onError: () => {
        toast.error("Failed to acknowledge alert");
      }
    }
  });

  const getAlertIcon = (type: string) => {
    switch (type) {
      case 'full': return <AlertTriangle className="h-5 w-5" />;
      case 'battery_low': return <Battery className="h-5 w-5" />;
      case 'sensor_offline': return <WifiOff className="h-5 w-5" />;
      case 'overflow_risk': return <Droplets className="h-5 w-5" />;
      default: return <AlertTriangle className="h-5 w-5" />;
    }
  };

  const getSeverityStyle = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-destructive bg-destructive/10 border-destructive/20';
      case 'warning': return 'text-chart-2 bg-chart-2/10 border-chart-2/20';
      default: return 'text-primary bg-primary/10 border-primary/20';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-sans tracking-tight text-primary">System Alerts</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Real-time incident response queue</p>
        </div>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as any)} className="w-full">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="unacknowledged" className="font-mono">Unacknowledged</TabsTrigger>
          <TabsTrigger value="all" className="font-mono">All History</TabsTrigger>
        </TabsList>

        <div className="mt-6">
          {isLoading ? (
            <div className="space-y-4">
              {Array(4).fill(0).map((_, i) => <Skeleton key={i} className="h-24 w-full" />)}
            </div>
          ) : alerts?.length === 0 ? (
            <div className="text-center py-24 bg-card border border-border rounded-lg">
              <CheckCircle2 className="mx-auto h-12 w-12 text-primary opacity-50 mb-4" />
              <h3 className="text-lg font-medium text-foreground">All clear</h3>
              <p className="text-muted-foreground text-sm mt-1 font-mono">No {tab === "unacknowledged" ? "pending" : ""} alerts in the system.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {alerts?.map(alert => (
                <Card key={alert.id} className={`border-l-4 ${
                  alert.severity === 'critical' ? 'border-l-destructive' :
                  alert.severity === 'warning' ? 'border-l-chart-2' : 'border-l-primary'
                } ${alert.acknowledged ? 'opacity-60' : ''}`}>
                  <CardContent className="p-4 sm:p-6 flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className={`p-3 rounded-full shrink-0 ${getSeverityStyle(alert.severity)}`}>
                      {getAlertIcon(alert.type)}
                    </div>
                    
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <Badge variant="outline" className="font-mono uppercase text-[10px]">
                          {alert.type.replace('_', ' ')}
                        </Badge>
                        <span className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                          <Clock className="w-3 h-3" />
                          {formatDistanceToNow(new Date(alert.createdAt), { addSuffix: true })}
                        </span>
                      </div>
                      <h4 className="text-lg font-medium">{alert.message}</h4>
                      <div className="flex items-center gap-3 text-sm text-muted-foreground font-mono">
                        <Link href={`/bins/${alert.binId}`} className="hover:text-primary transition-colors flex items-center gap-1">
                          {alert.binName}
                        </Link>
                        <span>•</span>
                        <span className="flex items-center gap-1"><MapPin className="w-3 h-3" /> {alert.binZone}</span>
                      </div>
                    </div>

                    {!alert.acknowledged && (
                      <div className="shrink-0 mt-4 sm:mt-0">
                        <Button 
                          onClick={() => ackMutation.mutate({ id: alert.id })}
                          disabled={ackMutation.isPending}
                          className="w-full sm:w-auto font-mono"
                        >
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                          Acknowledge
                        </Button>
                      </div>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>
          )}
        </div>
      </Tabs>
    </div>
  );
}
