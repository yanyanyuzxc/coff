import { ShoppingBag, Clock, CheckCircle2, MapPin, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { TimelineNode } from "@/hooks/use-after-sales";

const NODE_ICON: Record<TimelineNode["node"], typeof Clock> = {
  placed: ShoppingBag,
  accepted: Clock,
  ready: CheckCircle2,
  picked_up: MapPin,
  delivered: Truck,
};

// 各节点副标题（描述业务动作，与原型一致）
const NODE_DESC: Record<TimelineNode["node"], string> = {
  placed: "",
  accepted: "商家工作台点按/系统自动接单",
  ready: "商家在小票一体机上扫码通知骑手，状态变更为待取餐",
  picked_up: "骑手到店通过平台确认同传，状态变更为配送中",
  delivered: "",
};

function formatTime(iso?: string | null) {
  if (!iso) return null;
  return new Date(iso).toLocaleString("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  });
}

export function AfterSaleTimeline({ nodes }: { nodes: TimelineNode[] }) {
  return (
    <ol className="relative space-y-5">
      {nodes.map((n, idx) => {
        const Icon = NODE_ICON[n.node] ?? Clock;
        const reached = !!n.reached;
        const isLast = idx === nodes.length - 1;
        const isPendingDelivery = n.node === "delivered" && !reached;
        return (
          <li key={n.node} className="relative flex gap-3">
            {/* 连接竖线 */}
            {!isLast && (
              <span
                className={cn(
                  "absolute left-[11px] top-6 h-[calc(100%+0.25rem)] w-px",
                  reached ? "bg-primary/50" : "bg-[#333]"
                )}
              />
            )}
            {/* 节点圆点 */}
            <span
              className={cn(
                "relative z-10 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border",
                reached
                  ? "border-primary/60 bg-primary/20 text-primary"
                  : "border-[#333] bg-[#1a1a1a] text-muted-foreground/50"
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
            {/* 文案 */}
            <div className="-mt-0.5 pb-1">
              <div
                className={cn(
                  "text-sm font-medium",
                  reached ? "text-foreground" : "text-muted-foreground/60"
                )}
              >
                {n.label}
              </div>
              {isPendingDelivery ? (
                <div className="mt-0.5 text-xs text-muted-foreground/60 font-mono">配送中...</div>
              ) : (
                <>
                  {n.time && (
                    <div className="mt-0.5 font-mono text-xs text-muted-foreground">
                      {formatTime(n.time)}
                    </div>
                  )}
                  {NODE_DESC[n.node] && reached && (
                    <div className="mt-0.5 text-xs text-muted-foreground/70">{NODE_DESC[n.node]}</div>
                  )}
                </>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
