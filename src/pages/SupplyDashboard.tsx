import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDosSnapshot, type DosStatus } from "@/hooks/use-supply-dashboard";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Activity, Coffee, Zap, Eye, AlertTriangle, TrendingUp } from "lucide-react";

const STATUS_ORDER: Record<DosStatus, number> = { meltdown: 0, warning: 1, safe: 2 };

export default function SupplyDashboard() {
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState<"all" | DosStatus>("all");

  const { data, isLoading } = useDosSnapshot();

  const stores = data?.stores ?? [];

  // Sort: Red → Yellow → Green, then by dos ascending within each group
  const sortedStores = [...stores].sort((a, b) => {
    if (STATUS_ORDER[a.status] !== STATUS_ORDER[b.status]) {
      return STATUS_ORDER[a.status] - STATUS_ORDER[b.status];
    }
    return a.dos - b.dos;
  });

  const filteredStores =
    statusFilter === "all" ? sortedStores : sortedStores.filter((s) => s.status === statusFilter);

  const meltdownCount = stores.filter((s) => s.status === "meltdown").length;
  const warningCount = stores.filter((s) => s.status === "warning").length;
  const avgDoS =
    stores.length > 0 ? stores.reduce((sum, s) => sum + s.dos, 0) / stores.length : 0;

  const handleEmergencyPush = (storeId: string) => {
    navigate(`/supply/push?store=${storeId}&urgent=true`);
  };

  const handleViewPush = () => {
    navigate("/supply/push");
  };

  return (
    <div className="h-full space-y-4">
      {/* Header Stats Bar */}
      <div className="flex flex-wrap items-center justify-between gap-y-2">
        <div className="flex items-center gap-3">
          <Activity className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">全城产能监控</h1>
        </div>

        {/* Clickable Filter Stats */}
        <div className="flex flex-wrap gap-2">
          <Button
            variant={statusFilter === "meltdown" ? "destructive" : "ghost"}
            size="sm"
            onClick={() => setStatusFilter(statusFilter === "meltdown" ? "all" : "meltdown")}
            className="gap-2"
          >
            <span className="w-2 h-2 rounded-full bg-red-500" />
            熔断门店: {meltdownCount} 家
          </Button>
          <Button
            variant={statusFilter === "warning" ? "default" : "ghost"}
            size="sm"
            onClick={() => setStatusFilter(statusFilter === "warning" ? "all" : "warning")}
            className={`gap-2 ${statusFilter === "warning" ? "bg-yellow-600 hover:bg-yellow-700" : ""}`}
          >
            <span className="w-2 h-2 rounded-full bg-yellow-500" />
            备货门店: {warningCount} 家
          </Button>
          <div className="flex items-center gap-2 px-3 py-1.5 rounded-md bg-muted/50 shrink-0 whitespace-nowrap">
            <TrendingUp className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm text-muted-foreground">全网平均周转:</span>
            <span className="font-mono font-bold text-foreground">{avgDoS.toFixed(1)} 天</span>
          </div>
        </div>
      </div>

      {isLoading ? (
        <Card className="bg-card border-border">
          <CardContent className="flex items-center justify-center py-16 text-muted-foreground">
            加载中...
          </CardContent>
        </Card>
      ) : stores.length === 0 ? (
        <Card className="bg-card border-border">
          <CardContent className="flex flex-col items-center justify-center py-16 text-muted-foreground">
            <Coffee className="w-12 h-12 mb-4 opacity-50" />
            <p>暂无门店数据</p>
            <p className="text-sm">请先在门店管理中添加门店</p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredStores.map(({ storeId, storeName, dos, bottleneckMaterialName, status }) => (
            <Card
              key={storeId}
              className={`relative overflow-hidden transition-all duration-300 ${
                status === "meltdown"
                  ? "bg-red-950/80 border-red-500/50 animate-pulse"
                  : status === "warning"
                  ? "bg-yellow-950/60 border-yellow-500/30"
                  : "bg-emerald-950/30 border-emerald-500/20"
              }`}
            >
              {/* Status indicator glow */}
              {status === "meltdown" && (
                <div className="absolute inset-0 bg-gradient-to-b from-red-500/10 to-transparent pointer-events-none" />
              )}

              <CardContent className="p-4 space-y-3">
                {/* Store Name Header */}
                <div className="flex items-center justify-between">
                  <h3 className="font-medium text-foreground truncate">{storeName}</h3>
                  {status === "meltdown" && (
                    <AlertTriangle className="w-4 h-4 text-red-400 animate-pulse" />
                  )}
                </div>

                {/* Core DoS Number */}
                <div className="text-center py-2">
                  <span
                    className={`text-5xl font-bold font-mono ${
                      status === "meltdown"
                        ? "text-red-400"
                        : status === "warning"
                        ? "text-yellow-400"
                        : "text-emerald-400"
                    }`}
                  >
                    {dos.toFixed(1)}
                  </span>
                  <span className="text-sm text-muted-foreground ml-1">天</span>
                </div>

                {/* Bottleneck Badge */}
                {(status === "meltdown" || status === "warning") && bottleneckMaterialName && (
                  <Badge
                    variant="outline"
                    className={`w-full justify-center text-xs ${
                      status === "meltdown"
                        ? "border-red-500/50 text-red-300 bg-red-500/10"
                        : "border-yellow-500/50 text-yellow-300 bg-yellow-500/10"
                    }`}
                  >
                    ⚠️ 缺: {bottleneckMaterialName}
                  </Badge>
                )}

                {/* Action Buttons */}
                {status === "meltdown" && (
                  <Button
                    size="sm"
                    className="w-full bg-red-600 hover:bg-red-700 text-white"
                    onClick={() => handleEmergencyPush(storeId)}
                  >
                    <Zap className="w-4 h-4 mr-1" />
                    紧急调拨
                  </Button>
                )}
                {status === "warning" && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="w-full border-yellow-500/50 text-yellow-300 hover:bg-yellow-500/10"
                    onClick={handleViewPush}
                  >
                    <Eye className="w-4 h-4 mr-1" />
                    查看补货
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Legend */}
      <div className="flex items-center justify-center gap-6 pt-4 text-sm text-muted-foreground">
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-red-500" />
          <span>熔断区 (&lt;2天)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-yellow-500" />
          <span>备货区 (2-4天)</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-3 h-3 rounded-full bg-emerald-500" />
          <span>安全区 (≥4天)</span>
        </div>
      </div>
    </div>
  );
}
