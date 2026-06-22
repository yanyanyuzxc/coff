import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { AlertTriangle, Volume2, VolumeX, Clock, Package, CheckCircle, Server, Star, ThumbsDown, WifiOff, Wrench, Check, Loader2, Car } from "lucide-react";
import { cn, formatTimeHMS } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { useDashboardAlerts } from "@/hooks/use-dashboard";
import { useMarkReviewReviewed } from "@/hooks/use-reviews";
import { toast } from "sonner";
import type { AlertItem } from "@/hooks/use-dashboard";

// P0 紧急红、P1 重要橙、F2 普通蓝
function getSeverityMeta(severity: AlertItem["severity"]) {
  switch (severity) {
    case "high":
      return {
        textColor: "text-destructive",
        bgClass: "bg-gradient-to-r from-destructive/20 to-destructive/5 border border-destructive/30",
        pulse: true,
      };
    case "medium":
      return {
        textColor: "text-warning",
        bgClass: "bg-gradient-to-r from-warning/10 to-transparent border border-warning/20",
        pulse: false,
      };
    default: // low
      return {
        textColor: "text-blue-400",
        bgClass: "bg-gradient-to-r from-blue-500/10 to-transparent border border-blue-500/20",
        pulse: false,
      };
  }
}

function AlertIcon({ type, className }: { type: AlertItem["type"]; className?: string }) {
  switch (type) {
    case "order":               return <Clock     className={className} />;
    case "supply":              return <Package   className={className} />;
    case "system":              return <Server    className={className} />;
    case "reputation":          return <Star      className={className} />;
    case "rating":              return <ThumbsDown className={className} />;
    case "merchant_offline":    return <WifiOff   className={className} />;
    case "equipment":           return <Wrench    className={className} />;
    case "delivery_escalation": return <Car       className={className} />;
  }
}

const TYPE_LABELS: Record<AlertItem["type"], string> = {
  order:               "订单超时",
  supply:              "库存不足",
  system:              "系统监控",
  reputation:          "口碑预警",
  rating:              "差评",
  merchant_offline:    "商户离线",
  equipment:           "设备故障",
  delivery_escalation: "配送升级",
};

function extractOrderNo(detail: string): string | null {
  const m = detail.match(/订单\s+([A-Za-z0-9-]+)/);
  return m ? m[1] : null;
}

export function ExceptionMonitor() {
  const { data } = useDashboardAlerts();
  const navigate = useNavigate();
  const [soundEnabled, setSoundEnabled] = useState(false);
  // 本地立即隐藏已标记的差评，避免 30s 缓存导致按钮按下没反应
  const [locallyMarked, setLocallyMarked] = useState<Set<string>>(new Set());
  const markReviewed = useMarkReviewReviewed();

  const handleAlertClick = (alert: AlertItem) => {
    if (alert.type !== "delivery_escalation") return;
    const orderNo = extractOrderNo(alert.detail);
    if (orderNo) {
      navigate(`/orders?keyword=${encodeURIComponent(orderNo)}`);
    } else {
      navigate("/orders");
    }
  };

  const alerts = useMemo(
    () => (data?.items ?? []).filter((a) => !locallyMarked.has(a.id)),
    [data?.items, locallyMarked],
  );
  const highSeverityCount = data?.highCount ?? 0;
  const mediumCount = alerts.filter(a => a.severity === "medium").length;

  const handleMarkReviewed = (alert: AlertItem) => {
    markReviewed.mutate(alert.id, {
      onSuccess: () => {
        setLocallyMarked((prev) => {
          const next = new Set(prev);
          next.add(alert.id);
          return next;
        });
        toast.success("已标记为已处理");
      },
      onError: (e: Error) => toast.error("操作失败", { description: e.message }),
    });
  };

  const scrollRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);
  const scrollPosRef = useRef(0);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const SPEED = 20; // px/s
    let rafId = 0;
    let lastTs = 0;

    const step = (ts: number) => {
      if (!lastTs) lastTs = ts;
      const dt = ts - lastTs;
      lastTs = ts;

      const halfHeight = el.scrollHeight / 2;
      if (!pausedRef.current && halfHeight > el.clientHeight) {
        scrollPosRef.current += (SPEED * dt) / 1000;
        if (scrollPosRef.current >= halfHeight) {
          scrollPosRef.current -= halfHeight;
        }
        el.scrollTop = scrollPosRef.current;
      }
      rafId = requestAnimationFrame(step);
    };
    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, []);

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
          {mediumCount > 0 && (
            <span className="text-[10px] px-1.5 py-0.5 rounded bg-warning/15 text-warning numeric">
              {mediumCount} 重要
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
      <div
        ref={scrollRef}
        onMouseEnter={() => { pausedRef.current = true; }}
        onMouseLeave={() => { pausedRef.current = false; }}
        className="flex-1 overflow-y-auto space-y-1.5 scrollbar-thin"
      >
        {alerts.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            <CheckCircle className="w-4 h-4 mr-2 text-success" />
            暂无预警事件
          </div>
        ) : (
          [...alerts, ...alerts].map((alert, index) => {
            const isClone = index >= alerts.length;
            const { textColor, bgClass, pulse } = getSeverityMeta(alert.severity);
            const isClickable = !isClone && alert.type === "delivery_escalation";
            return (
              <div
                key={isClone ? `${alert.id}-clone` : alert.id}
                aria-hidden={isClone || undefined}
                onClick={isClickable ? () => handleAlertClick(alert) : undefined}
                role={isClickable ? "button" : undefined}
                tabIndex={isClickable ? 0 : undefined}
                className={cn(
                  "relative px-2.5 py-2 rounded text-xs transition-all duration-300 overflow-hidden",
                  bgClass,
                  index === 0 && "animate-in fade-in",
                  isClickable && "cursor-pointer hover:brightness-125",
                )}
              >
                {pulse && (
                  <div className="absolute inset-0 bg-destructive/10 animate-pulse pointer-events-none" />
                )}

                <div className="relative flex items-start gap-2">
                  <AlertIcon type={alert.type} className={cn("w-3.5 h-3.5 mt-0.5 flex-shrink-0", textColor)} />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className={cn("font-medium", textColor)}>
                        {alert.title}
                      </span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <span className="text-[10px] text-muted-foreground numeric">
                          {formatTimeHMS(alert.triggeredAt)}
                        </span>
                        {!isClone && (alert.type === "reputation" || alert.type === "rating") && (
                          <Button
                            variant="outline"
                            size="sm"
                            className="h-5 px-1.5 text-[10px] border-border/60 hover:border-primary/60"
                            disabled={markReviewed.isPending && markReviewed.variables === alert.id}
                            onClick={(e) => { e.stopPropagation(); handleMarkReviewed(alert); }}
                          >
                            {markReviewed.isPending && markReviewed.variables === alert.id ? (
                              <Loader2 className="w-3 h-3 animate-spin" />
                            ) : (
                              <>
                                <Check className="w-3 h-3 mr-0.5" />
                                标记已处理
                              </>
                            )}
                          </Button>
                        )}
                      </div>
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
          <div className="flex items-center gap-3 flex-wrap">
            {(["order", "supply", "rating", "merchant_offline", "system", "equipment", "reputation"] as AlertItem["type"][])
              .map((type) => {
                const count = alerts.filter(a => a.type === type).length;
                if (count === 0) return null;
                return (
                  <span key={type} className="flex items-center gap-1">
                    <AlertIcon type={type} className="w-3 h-3" />
                    {TYPE_LABELS[type]}: {count}
                  </span>
                );
              })}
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
