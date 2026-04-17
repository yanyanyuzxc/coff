import { useState } from "react";
import { AlertTriangle, Volume2, VolumeX, Clock, Package, CheckCircle } from "lucide-react";
import { cn, formatTimeHMS } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useDashboardAlerts } from "@/hooks/use-dashboard";

export function ExceptionMonitor() {
  const { data } = useDashboardAlerts();
  const [soundEnabled, setSoundEnabled] = useState(false);

  const alerts = data?.items ?? [];
  const highSeverityCount = data?.highCount ?? 0;

  return (
    <div className="bg-card border border-secondary rounded-lg p-3 h-full flex flex-col">
      {/* 标题栏 */}
      <div className="flex items-center justify-between mb-2 flex-shrink-0">
        <div className="flex items-center gap-2">
          <AlertTriangle className={cn(
            "w-4 h-4",
            highSeverityCount > 0 ? "text-destructive animate-pulse" : "text-warning"
          )} />
          <span className="text-sm font-medium">事件预警</span>
          {highSeverityCount > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-destructive/20 text-destructive numeric">
              {highSeverityCount} 紧急
            </span>
          )}
        </div>

        {/* 音效开关 */}
        <Button
          variant="ghost"
          size="sm"
          className="h-6 w-6 p-0"
          onClick={() => setSoundEnabled(!soundEnabled)}
        >
          {soundEnabled ? (
            <Volume2 className="w-3.5 h-3.5 text-primary" />
          ) : (
            <VolumeX className="w-3.5 h-3.5 text-muted-foreground" />
          )}
        </Button>
      </div>

      {/* 预警列表 */}
      <div className="flex-1 overflow-y-auto space-y-1.5 scrollbar-thin">
        {alerts.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            <CheckCircle className="w-4 h-4 mr-2 text-success" />
            暂无预警事件
          </div>
        ) : (
          alerts.map((alert, index) => {
            const isHigh = alert.severity === "high";
            const isOrder = alert.type === "order";
            return (
              <div
                key={alert.id}
                className={cn(
                  "relative px-2.5 py-2 rounded text-xs transition-all duration-300 overflow-hidden",
                  isHigh
                    ? "bg-gradient-to-r from-destructive/20 to-destructive/5 border border-destructive/30"
                    : "bg-gradient-to-r from-warning/10 to-transparent border border-warning/20",
                  index === 0 && "animate-fade-in"
                )}
              >
                {isHigh && (
                  <div className="absolute inset-0 bg-destructive/10 animate-pulse pointer-events-none" />
                )}

                <div className="relative flex items-start gap-2">
                  {isOrder
                    ? <Clock className={cn("w-3.5 h-3.5 mt-0.5 flex-shrink-0", isHigh ? "text-destructive" : "text-warning")} />
                    : <Package className={cn("w-3.5 h-3.5 mt-0.5 flex-shrink-0", isHigh ? "text-destructive" : "text-warning")} />
                  }
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn("font-medium", isHigh ? "text-destructive" : "text-warning")}>
                        {alert.title}
                      </span>
                      <span className="text-[10px] text-muted-foreground numeric flex-shrink-0">
                        {formatTimeHMS(alert.triggeredAt)}
                      </span>
                    </div>
                    <p className="text-muted-foreground mt-0.5 truncate">
                      {alert.detail}
                    </p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* 底部统计 */}
      <div className="flex-shrink-0 pt-2 border-t border-border mt-2">
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <Clock className="w-3 h-3" />
              订单异常: {alerts.filter(a => a.type === "order").length}
            </span>
            <span className="flex items-center gap-1">
              <Package className="w-3 h-3" />
              供应链: {alerts.filter(a => a.type === "supply").length}
            </span>
          </div>
          <span className={cn(
            "px-1.5 py-0.5 rounded",
            soundEnabled ? "bg-primary/20 text-primary" : "bg-muted"
          )}>
            {soundEnabled ? "音效开启" : "静音中"}
          </span>
        </div>
      </div>
    </div>
  );
}
