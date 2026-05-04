import { useListRoutes, useOptimizeRoutes, getListRoutesQueryKey } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Map, Navigation, Clock, Activity, Loader2, ArrowRight } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Link } from "wouter";

export default function Routes() {
  const queryClient = useQueryClient();
  const { data: routes, isLoading } = useListRoutes();

  const optimizeMutation = useOptimizeRoutes({
    mutation: {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListRoutesQueryKey() });
        toast.success("Routes optimized successfully based on current fill levels");
      },
      onError: () => {
        toast.error("Route optimization failed");
      }
    }
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-sans tracking-tight text-primary">Dispatch Routes</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Dynamic collection path planning</p>
        </div>
        <Button 
          onClick={() => optimizeMutation.mutate()}
          disabled={optimizeMutation.isPending}
          className="gap-2 font-mono"
          size="lg"
        >
          {optimizeMutation.isPending ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Activity className="w-4 h-4" />
          )}
          Trigger Optimization
        </Button>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 gap-4">
          {Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      ) : routes?.length === 0 ? (
        <div className="text-center py-24 bg-card border border-border rounded-lg">
          <Map className="mx-auto h-12 w-12 text-muted-foreground opacity-50 mb-4" />
          <h3 className="text-lg font-medium text-foreground">No active routes</h3>
          <p className="text-muted-foreground text-sm mt-1 font-mono">Trigger optimization to generate collection paths.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {routes?.map(route => (
            <Card key={route.id} className="border-card-border overflow-hidden">
              <div className={`h-2 w-full ${
                route.status === 'completed' ? 'bg-primary/50' :
                route.status === 'in_progress' ? 'bg-chart-2' : 'bg-secondary'
              }`} />
              <CardHeader className="pb-3">
                <div className="flex justify-between items-start">
                  <div>
                    <CardTitle className="text-xl font-bold font-sans">{route.name}</CardTitle>
                    <CardDescription className="font-mono mt-1 flex items-center gap-2">
                      <span className="bg-secondary px-2 py-0.5 rounded text-xs">{route.zone}</span>
                    </CardDescription>
                  </div>
                  <Badge variant={
                    route.status === 'completed' ? 'outline' :
                    route.status === 'in_progress' ? 'default' : 'secondary'
                  } className={
                    route.status === 'in_progress' ? 'bg-chart-2 text-white' : ''
                  }>
                    {route.status.toUpperCase().replace('_', ' ')}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-3 gap-4 py-4 border-y border-border/50 mb-4">
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                      <Navigation className="w-3 h-3" /> Distance
                    </div>
                    <div className="font-bold text-lg">{route.estimatedDistanceKm.toFixed(1)} km</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                      <Clock className="w-3 h-3" /> Est. Time
                    </div>
                    <div className="font-bold text-lg">{route.estimatedDurationMinutes}m</div>
                  </div>
                  <div className="space-y-1">
                    <div className="text-xs text-muted-foreground font-mono flex items-center gap-1">
                      <Map className="w-3 h-3" /> Stops
                    </div>
                    <div className="font-bold text-lg">{route.totalBins}</div>
                  </div>
                </div>

                <div>
                  <div className="text-sm font-medium mb-3 font-mono">Collection Waypoints</div>
                  <div className="flex flex-wrap gap-2">
                    {route.bins?.slice(0, 5).map(bin => (
                      <Link key={bin.id} href={`/bins/${bin.id}`}>
                        <Badge variant="outline" className="hover:bg-secondary cursor-pointer transition-colors font-mono font-normal">
                          {bin.name} ({bin.level}%)
                        </Badge>
                      </Link>
                    ))}
                    {(route.bins?.length || 0) > 5 && (
                      <Badge variant="secondary" className="font-mono font-normal">
                        +{(route.bins?.length || 0) - 5} more
                      </Badge>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
