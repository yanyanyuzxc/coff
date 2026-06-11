import { Sheet, SheetContent } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AfterSaleTimeline } from "./AfterSaleTimeline";
import { useAfterSaleDetail } from "@/hooks/use-after-sales";

function money(v: string | number | null | undefined) {
  if (v === null || v === undefined) return "—";
  return Number(v).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

interface Props {
  ticketId: string | null;
  orderNumber?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function AfterSaleDrawer({ ticketId, orderNumber, open, onOpenChange }: Props) {
  const { data, isLoading } = useAfterSaleDetail(open ? ticketId : null);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-xl bg-[#0e0e0e] border-l border-[#333] overflow-y-auto p-0"
      >
        {/* 头部 */}
        <div className="sticky top-0 z-10 border-b border-[#333] bg-[#0e0e0e] px-6 py-4">
          <h2 className="text-base font-bold text-foreground">
            原单全生命周期 · <span className="font-mono text-primary">{orderNumber ?? data?.ticket?.orderNumber}</span>
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            基本信息 / 物流出餐节点时间线 / 原单记账底盘
          </p>
        </div>

        <div className="space-y-6 px-6 py-5">
          {isLoading || !data ? (
            <div className="space-y-3">
              <Skeleton className="h-20 w-full bg-[#1a1a1a]" />
              <Skeleton className="h-40 w-full bg-[#1a1a1a]" />
              <Skeleton className="h-40 w-full bg-[#1a1a1a]" />
            </div>
          ) : (
            <>
              {/* ① 基本信息 */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">基本信息</h3>
                <div className="rounded-lg border border-[#333] bg-[#141414] p-4 text-sm">
                  <div className="text-foreground">
                    <span className="text-muted-foreground">收货地址：</span>
                    {data.basicInfo.deliveryAddress || "—"}
                  </div>
                  <div className="mt-1.5 text-foreground">
                    <span className="text-muted-foreground">配送距离：</span>
                    <span className="font-mono">
                      {data.basicInfo.deliveryDistanceKm !== null && data.basicInfo.deliveryDistanceKm !== undefined
                        ? `${money(data.basicInfo.deliveryDistanceKm)}km`
                        : "—"}
                    </span>
                  </div>
                </div>

                {/* 原单全量商品明细 */}
                <div className="overflow-hidden rounded-lg border border-[#333] bg-[#141414]">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-[#333] text-xs text-muted-foreground">
                        <th className="p-3 text-left font-normal">商品</th>
                        <th className="p-3 text-left font-normal">规格</th>
                        <th className="p-3 text-right font-normal">数量</th>
                        <th className="p-3 text-right font-normal">单价</th>
                      </tr>
                    </thead>
                    <tbody>
                      {data.basicInfo.orderItems.map((it, i) => (
                        <tr key={`${it.productId}-${i}`} className="border-b border-[#222] last:border-0">
                          <td className="p-3 font-medium text-foreground">{it.name}</td>
                          <td className="p-3 text-muted-foreground">{it.spec ?? "—"}</td>
                          <td className="p-3 text-right font-mono text-foreground">{it.quantity}</td>
                          <td className="p-3 text-right font-mono text-foreground">¥{money(it.unitPrice)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>

              {/* ② 物流出餐节点时间线 */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">物流与出餐节点</h3>
                <div className="rounded-lg border border-[#333] bg-[#141414] p-4">
                  <AfterSaleTimeline nodes={data.timeline} />
                </div>
              </section>

              {/* ③ 收付通账期记账底盘 */}
              <section className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  收付通账期记账底盘 · 实时账期标签明细
                </h3>
                <div className="overflow-hidden rounded-lg border border-[#333] bg-[#141414]">
                  {/* 消费者实付 */}
                  <LedgerRow label="消费者实付" value={`¥${money(data.ledger.consumerPaid)}`} strong />

                  {/* 垫资高亮带 */}
                  {data.ledger.hqSubsidized && (
                    <div className="mx-3 my-2 rounded-md border border-yellow-500/40 bg-yellow-500/10 px-3 py-2 text-xs leading-relaxed text-yellow-300 animate-pulse-glow">
                      <span className="font-semibold">总部收付通补差垫资单 · 总部已垫资：¥{money(data.ledger.hqSubsidyAmount)}</span>
                      <span className="ml-1 text-yellow-300/70">
                        （刚性总成本 ¥{money(data.ledger.rigidTotalCost)} − 消费者商品实付 ¥{money(data.ledger.consumerGoodsPaid)}）
                      </span>
                    </div>
                  )}

                  <LedgerRow
                    label="商家当期应记制作费"
                    value={`¥${money(data.ledger.makingFee)}`}
                  />
                  <LedgerRow
                    label="供应链原物料账期分成"
                    value={
                      <span className="font-mono">
                        {money(data.ledger.supplyMaterialPrice)}元
                        <span className="ml-1 text-xs text-muted-foreground">
                          （物料 {money(data.ledger.bomMaterialCost)} + 配送服务费 {money(data.ledger.supplyServiceFee)}）
                        </span>
                      </span>
                    }
                  />
                  <LedgerRow
                    label="总部实付跑腿平台配送费"
                    value={`¥${money(data.ledger.actualDeliveryFee)}`}
                    last
                  />
                </div>
              </section>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

function LedgerRow({
  label,
  value,
  strong,
  last,
}: {
  label: string;
  value: React.ReactNode;
  strong?: boolean;
  last?: boolean;
}) {
  return (
    <div
      className={cn(
        "flex items-center justify-between px-4 py-3 text-sm",
        !last && "border-b border-[#222]"
      )}
    >
      <span className={cn("text-muted-foreground", strong && "text-foreground")}>{label}</span>
      <span className={cn("font-mono text-foreground", strong && "font-bold text-base")}>{value}</span>
    </div>
  );
}
