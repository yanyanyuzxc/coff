import { useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  Loader2,
  RefreshCw,
  RotateCcw,
  Eye,
  Ticket,
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { toast } from "sonner";
import {
  useEscalations,
  useResolveEscalation,
  type EscalatedOrder,
  type EscalationAction,
} from "@/hooks/use-escalations";
import { CompensationCouponDialog } from "@/components/escalations/CompensationCouponDialog";

// ─── 升级原因映射 ───────────────────────────────────────────
const reasonMap: Record<string, { label: string; class: string }> = {
  DRIVER_CANCEL_EXCEED: { label: "骑手取消超限", class: "bg-destructive/15 text-destructive border-destructive/30" },
  DISPATCH_TIMEOUT: { label: "派单超时", class: "bg-orange-400/15 text-orange-400 border-orange-400/30" },
  UU_DISPATCH_FAILED: { label: "UU派单失败", class: "bg-yellow-400/15 text-yellow-400 border-yellow-400/30" },
};

// ─── 订单状态映射（复用订单中心口径）────────────────────────
const statusMap: Record<string, { label: string; class: string }> = {
  paid: { label: "已支付", class: "bg-yellow-400/15 text-yellow-400 border-yellow-400/30" },
  making: { label: "制作中", class: "bg-blue-400/15 text-blue-400 border-blue-400/30" },
  ready: { label: "待取餐", class: "bg-cyan-400/15 text-cyan-400 border-cyan-400/30" },
  rider_assigned: { label: "已派单", class: "bg-indigo-400/15 text-indigo-400 border-indigo-400/30" },
  picked_up: { label: "配送中", class: "bg-purple-400/15 text-purple-400 border-purple-400/30" },
  delivering: { label: "配送中", class: "bg-purple-400/15 text-purple-400 border-purple-400/30" },
  delivered: { label: "已送达", class: "bg-success/15 text-success border-success/30" },
  refunding: { label: "退款中", class: "bg-destructive/15 text-destructive border-destructive/30" },
};

// ─── 非发券类处置动作元数据 ─────────────────────────────────
const directActions: {
  action: Exclude<EscalationAction, "ISSUE_COUPON">;
  label: string;
  icon: typeof RefreshCw;
  btnClass: string;
  confirmTitle: string;
  confirmDesc: string;
  confirmClass: string;
}[] = [
  {
    action: "REFUND",
    label: "转全额退款",
    icon: RefreshCw,
    btnClass: "border-destructive/40 text-destructive hover:bg-destructive/10",
    confirmTitle: "确认转全额退款？",
    confirmDesc: "将按实付金额发起全额退款，订单状态变更为「退款中」。此操作不可撤销。",
    confirmClass: "bg-destructive hover:bg-destructive/90 text-destructive-foreground",
  },
  {
    action: "DISMISS",
    label: "标记已处理",
    icon: CheckCircle2,
    btnClass: "border-success/40 text-success hover:bg-success/10",
    confirmTitle: "确认标记已处理？",
    confirmDesc: "将该升级单标记为已处置（不退款），订单状态保持不变，移出待处置列表。",
    confirmClass: "bg-success hover:bg-success/90 text-white",
  },
  {
    action: "REDISPATCH",
    label: "继续观察",
    icon: Eye,
    btnClass: "border-primary/40 text-primary hover:bg-primary/10",
    confirmTitle: "确认继续观察？",
    confirmDesc: "将该升级单标记为已处置并继续等待派单，订单状态保持不变。",
    confirmClass: "bg-primary hover:bg-primary/90 text-primary-foreground",
  },
];

export default function EscalationCenter() {
  const navigate = useNavigate();
  const { data, isLoading, isError, isFetching, refetch } = useEscalations();
  const resolve = useResolveEscalation();

  // 确认弹窗（REFUND / DISMISS / REDISPATCH）
  const [pendingDirect, setPendingDirect] = useState<{
    order: EscalatedOrder;
    meta: (typeof directActions)[number];
  } | null>(null);

  // 发券补偿弹窗
  const [couponTarget, setCouponTarget] = useState<EscalatedOrder | null>(null);

  const orders = data ?? [];

  const handleDirectConfirm = () => {
    if (!pendingDirect) return;
    const { order, meta } = pendingDirect;
    resolve.mutate(
      { orderId: order.order_id, payload: { action: meta.action } },
      {
        onSuccess: (res) => {
          toast.success(res.message || `${meta.label}成功`);
          setPendingDirect(null);
        },
        onError: (e: Error) => {
          toast.error(`${meta.label}失败`, { description: e.message });
        },
      }
    );
  };

  const handleCouponConfirm = (couponTemplateId: string, note: string) => {
    if (!couponTarget) return;
    resolve.mutate(
      {
        orderId: couponTarget.order_id,
        payload: { action: "ISSUE_COUPON", couponTemplateId, note: note || undefined },
      },
      {
        onSuccess: (res) => {
          toast.success(res.message || "已发放补偿券，订单继续履约");
          setCouponTarget(null);
        },
        onError: (e: Error) => {
          toast.error("发券补偿失败", { description: e.message });
        },
      }
    );
  };

  return (
    <div className="h-full flex flex-col gap-2">
      {/* Header */}
      <div className="flex items-center gap-3 flex-shrink-0">
        <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => navigate(-1)}>
          <ArrowLeft className="w-4 h-4" />
        </Button>
        <div className="flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 text-warning" />
          <div>
            <h1 className="text-base font-semibold">待处置升级单</h1>
            <p className="text-xs text-muted-foreground">
              升级人工客服、尚未处置的配送异常订单
            </p>
          </div>
        </div>
        <div className="ml-auto flex items-center gap-2">
          <div className="text-xs text-muted-foreground">
            待处置
            <span className="font-mono font-bold text-warning ml-1">{orders.length}</span> 单
          </div>
          <Button
            size="sm"
            variant="outline"
            onClick={() => refetch()}
            disabled={isFetching}
            className="h-8 text-xs gap-1.5"
          >
            <RotateCcw className={cn("w-3 h-3", isFetching && "animate-spin")} />
            刷新
          </Button>
        </div>
      </div>

      {/* Table */}
      <div className="flex-1 min-h-0 overflow-auto border border-secondary rounded-lg bg-card">
        {isLoading ? (
          <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
            <Loader2 className="w-4 h-4 animate-spin mr-2" /> 加载中...
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-sm">
            <AlertTriangle className="w-6 h-6 text-destructive" />
            <span className="text-muted-foreground">升级单加载失败，请稍后重试</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => refetch()}
              disabled={isFetching}
              className="h-8 text-xs gap-1.5"
            >
              <RotateCcw className={cn("w-3 h-3", isFetching && "animate-spin")} />
              重试
            </Button>
          </div>
        ) : (
          <Table className="min-w-[1080px]">
            <TableHeader>
              <TableRow className="bg-muted/30 hover:bg-muted/30">
                <TableHead className="text-xs w-[130px]">订单号</TableHead>
                <TableHead className="text-xs">门店</TableHead>
                <TableHead className="text-xs">客户</TableHead>
                <TableHead className="text-xs text-center">状态</TableHead>
                <TableHead className="text-xs text-center">升级原因</TableHead>
                <TableHead className="text-xs text-right">实付</TableHead>
                <TableHead className="text-xs">升级时间</TableHead>
                <TableHead className="text-xs text-right pr-4">处置</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center text-muted-foreground py-16">
                    <div className="flex flex-col items-center gap-2">
                      <CheckCircle2 className="w-6 h-6 text-success" />
                      暂无待处置升级单
                    </div>
                  </TableCell>
                </TableRow>
              ) : (
                orders.map((o) => {
                  const reason = reasonMap[o.escalation_reason] ?? {
                    label: o.escalation_reason,
                    class: "bg-muted/30 text-muted-foreground border-muted/30",
                  };
                  const st = statusMap[o.status] ?? {
                    label: o.status,
                    class: "bg-muted/30 text-muted-foreground border-muted/30",
                  };
                  const busy = resolve.isPending && resolve.variables?.orderId === o.order_id;
                  return (
                    <TableRow key={o.order_id} className="hover:bg-primary/5">
                      <TableCell className="font-mono text-xs py-2">{o.order_no}</TableCell>
                      <TableCell className="text-xs py-2 text-muted-foreground">
                        <div className="max-w-[160px] truncate" title={o.store_name}>
                          {o.store_name || "-"}
                        </div>
                      </TableCell>
                      <TableCell className="text-xs py-2">
                        <div className="text-foreground truncate max-w-[140px]">{o.customer_name || "-"}</div>
                        <div className="font-mono text-[10px] text-muted-foreground">{o.customer_phone || "-"}</div>
                      </TableCell>
                      <TableCell className="py-2 text-center">
                        <Badge className={cn("text-[10px]", st.class)}>{st.label}</Badge>
                      </TableCell>
                      <TableCell className="py-2 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <Badge className={cn("text-[10px]", reason.class)}>{reason.label}</Badge>
                          {Number(o.reassign_count ?? 0) > 0 && (
                            <span className="text-[10px] text-muted-foreground">
                              改派 {o.reassign_count} 次
                            </span>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="font-mono text-xs py-2 text-right font-bold text-primary">
                        ¥{Number(o.paid_amount ?? 0).toFixed(2)}
                      </TableCell>
                      <TableCell className="font-mono text-xs py-2 text-muted-foreground">
                        {o.escalated_at ? format(new Date(o.escalated_at), "MM-dd HH:mm") : "-"}
                      </TableCell>
                      <TableCell className="py-2 pr-4">
                        <div className="flex items-center justify-end gap-1.5">
                          {directActions.map((meta) => {
                            const Icon = meta.icon;
                            return (
                              <Button
                                key={meta.action}
                                size="sm"
                                variant="outline"
                                disabled={busy}
                                onClick={() => setPendingDirect({ order: o, meta })}
                                className={cn("h-7 px-2 text-[11px] gap-1 bg-transparent", meta.btnClass)}
                              >
                                <Icon className="w-3 h-3" />
                                {meta.label}
                              </Button>
                            );
                          })}
                          <Button
                            size="sm"
                            disabled={busy}
                            onClick={() => setCouponTarget(o)}
                            className="h-7 px-2 text-[11px] gap-1 bg-primary hover:bg-primary/90 text-primary-foreground"
                          >
                            {busy ? <Loader2 className="w-3 h-3 animate-spin" /> : <Ticket className="w-3 h-3" />}
                            发券补偿
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        )}
      </div>

      {/* 直接处置确认弹窗 */}
      <AlertDialog
        open={!!pendingDirect}
        onOpenChange={(open) => {
          if (!open && !resolve.isPending) setPendingDirect(null);
        }}
      >
        <AlertDialogContent className="bg-card border-secondary">
          <AlertDialogHeader>
            <AlertDialogTitle>{pendingDirect?.meta.confirmTitle}</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              {pendingDirect && (
                <>
                  <span className="font-mono text-foreground">#{pendingDirect.order.order_no}</span>
                  {" · "}
                  {pendingDirect.order.store_name}
                  {" · 实付 "}
                  <span className="font-mono text-primary">
                    ¥{Number(pendingDirect.order.paid_amount ?? 0).toFixed(2)}
                  </span>
                  <br />
                  {pendingDirect.meta.confirmDesc}
                </>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={resolve.isPending} className="text-xs">
              取消
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={resolve.isPending}
              onClick={(e) => {
                e.preventDefault();
                handleDirectConfirm();
              }}
              className={cn("text-xs", pendingDirect?.meta.confirmClass)}
            >
              {resolve.isPending ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                  处理中...
                </>
              ) : (
                "确认"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* 发券补偿弹窗 */}
      <CompensationCouponDialog
        open={!!couponTarget}
        onOpenChange={(open) => {
          if (!open && !resolve.isPending) setCouponTarget(null);
        }}
        orderNo={couponTarget?.order_no}
        submitting={resolve.isPending}
        onConfirm={handleCouponConfirm}
      />
    </div>
  );
}
