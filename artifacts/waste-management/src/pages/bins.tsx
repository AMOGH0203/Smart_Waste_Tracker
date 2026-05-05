import { useState } from "react";
import { useListBins, useGetBinStats } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Search, MapPin, Battery, Activity, ArrowRight, Trash2 } from "lucide-react";
import { Link } from "wouter";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function Bins() {
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  
  const { data: stats, isLoading: statsLoading } = useGetBinStats();
  const { data: bins, isLoading } = useListBins({ 
    status: statusFilter === "all" ? undefined : statusFilter as any 
  });

  const filteredBins = bins?.filter(bin => 
    bin.name.toLowerCase().includes(search.toLowerCase()) || 
    bin.address.toLowerCase().includes(search.toLowerCase()) ||
    bin.zone.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-3xl font-bold font-sans tracking-tight text-primary">IoT Bin Network</h1>
          <p className="text-muted-foreground font-mono text-sm mt-1">Manage and monitor municipal waste assets</p>
        </div>
      </div>

      {!statsLoading && stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <Card className="bg-card border-card-border p-4 flex flex-col items-center justify-center text-center">
            <div className="text-2xl font-bold text-primary">{stats.total}</div>
            <div className="text-xs text-muted-foreground font-mono mt-1">Total Bins</div>
          </Card>
          <Card className="bg-card border-card-border p-4 flex flex-col items-center justify-center text-center">
            <div className="text-2xl font-bold">{stats.ok}</div>
            <div className="text-xs text-muted-foreground font-mono mt-1">Healthy</div>
          </Card>
          <Card className="bg-card border-card-border p-4 flex flex-col items-center justify-center text-center">
            <div className="text-2xl font-bold text-chart-2">{stats.warning}</div>
            <div className="text-xs text-muted-foreground font-mono mt-1">Warning</div>
          </Card>
          <Card className="bg-card border-card-border p-4 flex flex-col items-center justify-center text-center">
            <div className="text-2xl font-bold text-destructive">{stats.critical}</div>
            <div className="text-xs text-muted-foreground font-mono mt-1">Critical</div>
          </Card>
        </div>
      )}

      <div className="flex flex-col sm:flex-row gap-4 items-center">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by ID, name, or address..." 
            className="pl-9 font-mono"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-full sm:w-[180px] font-mono">
            <SelectValue placeholder="Filter by status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Statuses</SelectItem>
            <SelectItem value="ok">{"OK (< 70%)"}</SelectItem>
            <SelectItem value="warning">Warning (70-90%)</SelectItem>
            <SelectItem value="critical">{"Critical (> 90%)"}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {Array(6).fill(0).map((_, i) => <Skeleton key={i} className="h-48" />)}
        </div>
      ) : filteredBins?.length === 0 ? (
        <div className="text-center py-24 bg-card border border-border rounded-lg">
          <Trash2 className="mx-auto h-12 w-12 text-muted-foreground opacity-50 mb-4" />
          <h3 className="text-lg font-medium text-foreground">No bins found</h3>
          <p className="text-muted-foreground text-sm mt-1">Try adjusting your filters or search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {filteredBins?.map(bin => (
            <Card key={bin.id} className="bg-card border-card-border flex flex-col hover:border-primary/50 transition-colors">
              <CardHeader className="pb-3 flex flex-row items-start justify-between">
                <div>
                  <CardTitle className="text-base font-bold flex items-center gap-2">
                    {bin.name}
                  </CardTitle>
                  <div className="text-xs text-muted-foreground font-mono mt-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" />
                    {bin.zone}
                  </div>
                </div>
                <Badge variant={
                  bin.status === 'critical' ? 'destructive' : 
                  bin.status === 'warning' ? 'default' : 'secondary'
                } className={
                  bin.status === 'warning' ? 'bg-chart-2 hover:bg-chart-2/80 text-white' : ''
                }>
                  {bin.status.toUpperCase()}
                </Badge>
              </CardHeader>
              <CardContent className="flex-1 flex flex-col">
                <div className="space-y-4 flex-1">
                  <div>
                    <div className="flex justify-between text-sm mb-1 font-mono">
                      <span className="text-muted-foreground">Fill Level</span>
                      <span className={
                        bin.level > 90 ? 'text-destructive font-bold' : 
                        bin.level > 70 ? 'text-chart-2 font-bold' : 'text-primary'
                      }>{bin.level}%</span>
                    </div>
                    <div className="h-2 w-full bg-secondary rounded-full overflow-hidden">
                      <div 
                        className={`h-full transition-all duration-700 ease-in-out ${
                          bin.level > 90 ? 'bg-destructive' : 
                          bin.level > 70 ? 'bg-chart-2' : 'bg-primary'
                        }`}
                        style={{ width: `${bin.level}%` }}
                      />
                    </div>
                    <div className="text-[10px] text-muted-foreground mt-1 text-right">
                      {Math.round((bin.level / 100) * bin.capacity)} / {bin.capacity}L
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs font-mono text-muted-foreground border-t pt-3">
                    <div className="flex items-center gap-1">
                      <Battery className="w-3 h-3" />
                      {bin.batteryLevel}%
                    </div>
                    <div className="flex items-center gap-1 justify-end">
                      <Activity className="w-3 h-3" />
                      {new Date(bin.lastUpdated).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </div>
                  </div>
                </div>

                <div className="mt-4 pt-3 border-t flex justify-end">
                  <Link href={`/bins/${bin.id}`} className="text-sm font-medium text-primary hover:text-primary/80 flex items-center gap-1 transition-colors">
                    View Details <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
