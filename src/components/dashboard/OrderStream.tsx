import { useRef, useEffect, useState } from "react";
import { Activity, Coffee, Clock } from "lucide-react";
import { cn, formatTimeHMS } from "@/lib/utils";
import { useOrderStream } from "@/hooks/use-dashboard";

const statusConfig: Record<string, { label: string; color: string }> = {
  pending: { label: "待支付", color: "text-orange-400" },
  paid:    { label: "待接单", color: "text-yellow-400" },
  making:  { label: "制作中", color: "text-emerald-400" },
};

export function OrderStream() {
  const { data } = useOrderStream();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [isAutoScroll, setIsAutoScroll] = useState(true);

  const orders = data?.items ?? [];

  useEffect(() => {
    if (isAutoScroll && scrollRef.current) scrollRef.current.scrollTop = 0;
  }, [orders, isAutoScroll]);

  const getItemsSummary = (items: { productName: string; quantity: number }[]) => {
    if (!items || items.length === 0) return "—";
    const grouped = new Map<string, number>();
    items.forEach((i) => {
      grouped.set(i.productName, (grouped.get(i.productName) || 0) + i.quantity);
    });
    return Array.from(grouped.entries()).map(([name, qty]) => `${name}×${qty}`).join(" ");
  };

  return (
    <div className="bg-card border border-secondary rounded-lg p-3 h-full flex flex-col">
      <div className="flex items-center justify-between mb-2 flex-shrink-0">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">实时订单流</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[10px] text-muted-foreground numeric">{orders.length} 条</span>
          <div className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
        </div>
      </div>

      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto space-y-1 scrollbar-thin"
        onMouseEnter={() => setIsAutoScroll(false)}
        onMouseLeave={() => setIsAutoScroll(true)}
      >
        {orders.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            暂无订单数据，等待新订单...
          </div>
        ) : (
          orders.map((order) => {
            const status = statusConfig[order.status] || statusConfig.pending;
            return (
              <div
                key={order.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded text-xs transition-all duration-500 border border-border/50 bg-card"
              >
                <span className="numeric text-muted-foreground w-16 flex-shrink-0">
                  {formatTimeHMS(order.createdAt)}
                </span>
                <span className="text-foreground/80 flex-1 truncate">
                  {getItemsSummary(order.items)}
                </span>
                <span className="numeric text-foreground font-medium w-14 text-right flex-shrink-0">
                  ¥{order.totalAmount.toFixed(0)}
                </span>
                <span className="text-foreground/60 w-20 truncate text-right flex-shrink-0">
                  {order.storeName}
                </span>
                <div className={cn("flex items-center gap-1 flex-shrink-0 w-16 justify-end", status.color)}>
                  {(order.status === "pending" || order.status === "paid") ? <Clock className="w-3 h-3" /> : <Coffee className="w-3 h-3" />}
                  <span className="text-[10px]">{status.label}</span>
                </div>
              </div>
            );
          })
        )}
      </div>

      <div className="flex-shrink-0 pt-2 border-t border-border mt-2">
        <div className="flex justify-between text-[10px] text-muted-foreground">
          <span>每 10 秒自动刷新 · 悬停暂停滚动</span>
          <span className="numeric">更新: {new Date().toLocaleTimeString("zh-CN")}</span>
        </div>
      </div>
    </div>
  );
}
