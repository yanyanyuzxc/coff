import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";
import { AfterSaleHeader } from "@/components/after-sale/AfterSaleHeader";
import { EvidenceImages } from "@/components/after-sale/EvidenceImages";
import { OverturnDialog, UpholdConfirm } from "@/components/after-sale/VerdictDialogs";
import {
  useAppeals,
  useAppealDetail,
  type AppealPenalty,
  type AppealStatus,
} from "@/hooks/use-after-sales";

const APPEAL_STATUS_CLS: Record<AppealStatus, string> = {
  pending_appeal: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  appealing: "bg-yellow-500/20 text-yellow-300 border-yellow-500/30",
  upheld: "bg-red-500/20 text-red-400 border-red-500/30",
  expired_confirmed: "bg-muted/30 text-muted-foreground border-border",
  overturned_logistics: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
  overturned_platform: "bg-emerald-500/20 text-emerald-400 border-emerald-500/30",
};

export default function MerchantAppeal() {
  const [statusFilter, setStatusFilter] = useState<AppealStatus | "all">("appealing");
  const [page, setPage] = useState(1);
  const pageSize = 20;

  const { data, isLoading } = useAppeals({ status: statusFilter, page, pageSize });
  const items = data?.items ?? [];
  const total = data?.total ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / pageSize));

  return (
    <div className="h-full space-y-4 overflow-y-auto pb-6">
      <AfterSaleHeader active="appeals" />

      {/* 收付通锁死机制说明带 */}
      <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 px-4 py-3 text-xs leading-relaxed text-yellow-300/90">
        <span className="font-semibold">⚠ 收付通账期锁死锁账机制：</span>
        处于「48 小时申诉中」或「待总部二审裁决」的客诉单，在周期结算日到来时，系统自动执行「结算挂账锁死」——对应的微信收付通分账指令（Profit Sharing API）暂停下发，资金继续挂账冻结，直至二审运营结案后方可释放，防止因审核延迟导致错记上账日与微信真实资金流断账。
      </div>

      {/* 发票分流规则说明带 */}
      <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3 text-xs leading-relaxed text-muted-foreground">
        <span className="font-semibold text-primary">发票记账分流规则：</span>
        普通单与门店责任罚款单，供应链发票自动开给【门店商户】；凡标记为 平台兜底 或 消费者商品实付 &lt; 刚性总成本的【总部收付通补差垫资单】（含 0/1/2/3 元单）的物料消耗，系统在供应链记账模块单独打包生成《总部营销赠饮原物料账单》，发票由供应链直接开给【总部公司】（类目：营销促销商品），规避票款不一致与虚开发票风险。
      </div>

      {/* 筛选条 */}
      <Card className="bg-[#121212] border-[#333]">
        <CardContent className="flex items-center gap-3 p-3">
          <div className="space-y-1">
            <span className="text-xs text-muted-foreground">申诉状态</span>
            <Select
              value={statusFilter}
              onValueChange={(v) => {
                setStatusFilter(v as AppealStatus | "all");
                setPage(1);
              }}
            >
              <SelectTrigger className="w-44 bg-[#0a0a0a] border-[#333]">
                <SelectValue placeholder="申诉中" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">全部</SelectItem>
                <SelectItem value="appealing">待二审裁决</SelectItem>
                <SelectItem value="upheld">维持原判</SelectItem>
                <SelectItem value="overturned_logistics">已改判-物流责任</SelectItem>
                <SelectItem value="overturned_platform">已改判-平台兜底</SelectItem>
                <SelectItem value="expired_confirmed">逾期未申诉</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="ml-auto text-xs text-muted-foreground">
            双向对账看板 · 加盟商 48 小时申诉复核 · 共{" "}
            <span className="font-mono text-foreground">{total}</span> 单
          </div>
        </CardContent>
      </Card>

      {/* 看板列表 */}
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-56 w-full bg-[#1a1a1a]" />
          <Skeleton className="h-56 w-full bg-[#1a1a1a]" />
        </div>
      ) : items.length === 0 ? (
        <Card className="bg-[#121212] border-[#333]">
          <CardContent className="py-12 text-center text-sm text-muted-foreground">暂无申诉记录</CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {items.map((p) => (
            <AppealBoardCard key={p.penaltyId} penalty={p} />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="flex items-center justify-end gap-2 text-xs text-muted-foreground">
          <span>
            第 {page} / {totalPages} 页
          </span>
          <Button variant="outline" size="sm" className="h-7 border-[#333]" disabled={page <= 1} onClick={() => setPage(page - 1)}>
            上一页
          </Button>
          <Button variant="outline" size="sm" className="h-7 border-[#333]" disabled={page >= totalPages} onClick={() => setPage(page + 1)}>
            下一页
          </Button>
        </div>
      )}
    </div>
  );
}

function AppealBoardCard({ penalty }: { penalty: AppealPenalty }) {
  const { data, isLoading } = useAppealDetail(penalty.penaltyId);
  const [overturnOpen, setOverturnOpen] = useState(false);
  const [upholdOpen, setUpholdOpen] = useState(false);

  const canVerdict = penalty.appealStatus === "appealing";
  const statusCls = APPEAL_STATUS_CLS[penalty.appealStatus] ?? "bg-muted text-muted-foreground border-border";

  return (
    <Card className="bg-[#121212] border-[#333]">
      <CardContent className="p-0">
        {/* 卡头 */}
        <div className="flex items-center justify-between gap-2 border-b border-[#333] px-5 py-3">
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <span className="shrink-0 font-mono text-sm font-bold text-foreground">{penalty.orderNumber}</span>
            <span className="truncate text-sm text-muted-foreground">{penalty.merchantName}</span>
          </div>
          <Badge variant="outline" className={statusCls + " shrink-0 text-xs"}>
            {penalty.appealStatusLabel}
          </Badge>
        </div>

        {/* 双栏对账 */}
        <div className="grid grid-cols-1 md:grid-cols-2">
          {/* 左：用户客诉 */}
          <div className="space-y-3 border-b border-[#333] p-5 md:border-b-0 md:border-r">
            <div className="text-xs font-semibold text-primary">用户客诉（左）</div>
            {isLoading || !data ? (
              <Skeleton className="h-32 w-full bg-[#1a1a1a]" />
            ) : (
              <>
                <Field label="客诉原因">
                  <div className="text-sm font-medium text-foreground">{data.complaint.reasonLabel}</div>
                </Field>
                <Field label="理赔数量">
                  {data.complaint.claimItems.map((ci, i) => (
                    <div key={i} className="text-sm font-medium text-foreground">
                      {ci.productName} ×{ci.quantity}
                    </div>
                  ))}
                </Field>
                {data.complaint.description && (
                  <Field label="补充说明">
                    <div className="text-sm text-muted-foreground">{data.complaint.description}</div>
                  </Field>
                )}
                <Field label="强制凭证">
                  <EvidenceImages images={data.complaint.evidenceImages} variant="list" size={44} />
                </Field>
              </>
            )}
          </div>

          {/* 右：商家申诉 */}
          <div className="space-y-3 p-5">
            <div className="text-xs font-semibold text-primary">商家申诉（右）</div>
            {isLoading || !data ? (
              <Skeleton className="h-32 w-full bg-[#1a1a1a]" />
            ) : (
              <>
                <Field label="申诉理由">
                  <div className="text-sm leading-relaxed text-foreground">{data.appeal.appealReason || "—"}</div>
                </Field>
                <Field label="反证照片">
                  <EvidenceImages images={data.appeal.appealEvidenceImages} variant="list" size={44} />
                </Field>
              </>
            )}
          </div>
        </div>

        {/* 裁决按钮（仅 appealing 显示） */}
        {canVerdict && (
          <div className="flex items-center justify-end gap-2 border-t border-[#333] px-5 py-3">
            <Button
              className="bg-red-500 text-white hover:bg-red-600"
              onClick={() => setUpholdOpen(true)}
            >
              维持原判 - 确认扣款
            </Button>
            <Button
              className="bg-primary text-primary-foreground hover:bg-primary/90"
              onClick={() => setOverturnOpen(true)}
            >
              同意商家申诉并改判
            </Button>
          </div>
        )}
      </CardContent>

      <OverturnDialog
        penaltyId={penalty.penaltyId}
        orderNumber={penalty.orderNumber}
        open={overturnOpen}
        onOpenChange={setOverturnOpen}
      />
      <UpholdConfirm penaltyId={penalty.penaltyId} open={upholdOpen} onOpenChange={setUpholdOpen} />
    </Card>
  );
}

function Field({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("space-y-1", className)}>
      <div className="text-[11px] uppercase tracking-wide text-muted-foreground">{label}</div>
      {children}
    </div>
  );
}
