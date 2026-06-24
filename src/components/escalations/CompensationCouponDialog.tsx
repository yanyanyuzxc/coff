import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Loader2, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { useCoupons, type CouponItem } from "@/hooks/use-marketing";

const categoryLabels: Record<string, string> = { product: "商品券", delivery: "配送券" };

interface CompensationCouponDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** 当前处置的升级单订单号，仅用于标题展示 */
  orderNo?: string;
  submitting?: boolean;
  /** 确认发券：携带券模板 ID 与备注 */
  onConfirm: (couponTemplateId: string, note: string) => void;
}

/**
 * 发券补偿（ISSUE_COUPON）券模板选择器。
 * 复用 CouponDialog 的分组单选样式：useCoupons(1,100) 拉券、filter active、按 product/delivery 分组。
 */
export function CompensationCouponDialog({
  open,
  onOpenChange,
  orderNo,
  submitting = false,
  onConfirm,
}: CompensationCouponDialogProps) {
  const [selectedCoupon, setSelectedCoupon] = useState<string>("");
  const [note, setNote] = useState<string>("");

  const { data: couponData, isLoading: loadingCoupons } = useCoupons(1, 100);
  const couponOptions = (couponData?.items ?? []).filter((c) => c.status === "active");
  const groupedOptions: { key: "product" | "delivery"; label: string; items: CouponItem[] }[] = [
    { key: "product", label: "商品券", items: couponOptions.filter((c) => c.category === "product") },
    { key: "delivery", label: "配送券", items: couponOptions.filter((c) => c.category === "delivery") },
  ].filter((g) => g.items.length > 0);

  // 关闭时复位
  useEffect(() => {
    if (!open) {
      setSelectedCoupon("");
      setNote("");
    }
  }, [open]);

  const handleSubmit = () => {
    if (!selectedCoupon) return;
    onConfirm(selectedCoupon, note.trim());
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-[#0A0A0A]/95 backdrop-blur-xl border-[#2A2A2E] sm:max-w-md p-0 overflow-hidden">
        <DialogHeader className="p-5 pb-3 border-b border-[#2A2A2E]">
          <DialogTitle className="text-base font-semibold text-white">
            发券补偿
            {orderNo && (
              <span className="ml-2 font-mono text-xs text-[#7F00FF]">#{orderNo}</span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
          {/* 券种选择 */}
          <div>
            <h4 className="text-[10px] text-[#6B7280] uppercase tracking-wider mb-2">选择补偿券模板</h4>
            {loadingCoupons ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 className="w-5 h-5 animate-spin text-[#6B7280]" />
              </div>
            ) : couponOptions.length === 0 ? (
              <div className="flex flex-col items-center py-6 gap-2">
                <Inbox className="w-6 h-6 text-[#6B7280]" />
                <span className="text-xs text-[#6B7280]">暂无可用券模板</span>
              </div>
            ) : (
              <RadioGroup value={selectedCoupon} onValueChange={setSelectedCoupon} className="space-y-3">
                {groupedOptions.map((group) => (
                  <div key={group.key} className="space-y-2">
                    <div className="flex items-center gap-2 px-1">
                      <span className="text-[10px] uppercase tracking-wider text-[#6B7280]">{group.label}</span>
                      <span className="text-[10px] text-[#4B5563]">· {group.items.length}</span>
                    </div>
                    {group.items.map((coupon) => {
                      const isSelected = selectedCoupon === coupon.id;
                      const isDelivery = coupon.category === "delivery";
                      const thresholdText =
                        coupon.minOrder > 0
                          ? isDelivery
                            ? ` · 配送费满${coupon.minOrder}可用`
                            : ` · 满${coupon.minOrder}可用`
                          : " · 无门槛";
                      return (
                        <div key={coupon.id}>
                          <RadioGroupItem value={coupon.id} id={`comp-${coupon.id}`} className="peer sr-only" />
                          <Label
                            htmlFor={`comp-${coupon.id}`}
                            className={cn(
                              "flex items-center gap-3 p-3 rounded-lg cursor-pointer transition-all",
                              "bg-[#121212] border hover:border-[#444444]",
                              isSelected ? "border-[#7F00FF] bg-[#7F00FF]/5" : "border-[#2A2A2E]"
                            )}
                          >
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2">
                                <span
                                  className={cn(
                                    "text-[10px] px-1.5 py-0.5 rounded border font-normal shrink-0",
                                    isDelivery
                                      ? "border-cyan-500/40 text-cyan-300 bg-cyan-500/5"
                                      : "border-[#7F00FF]/40 text-[#a685ff] bg-[#7F00FF]/5"
                                  )}
                                >
                                  {categoryLabels[coupon.category] ?? coupon.category}
                                </span>
                                <span className={cn("text-sm font-medium transition-colors truncate", isSelected ? "text-white" : "text-[#9CA3AF]")}>
                                  {coupon.name}
                                </span>
                              </div>
                              <div className="text-[11px] text-[#6B7280] truncate mt-0.5">
                                面值 ¥{coupon.value}{thresholdText}
                              </div>
                            </div>
                            <div
                              className={cn(
                                "w-4 h-4 rounded-full border-2 flex items-center justify-center transition-all flex-shrink-0",
                                isSelected ? "border-[#7F00FF] bg-[#7F00FF]" : "border-[#444444]"
                              )}
                            >
                              {isSelected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                            </div>
                          </Label>
                        </div>
                      );
                    })}
                  </div>
                ))}
              </RadioGroup>
            )}
          </div>

          {/* 处置备注 */}
          <div>
            <h4 className="text-[10px] text-[#6B7280] uppercase tracking-wider mb-2">处置备注（选填，最长 200 字）</h4>
            <Textarea
              value={note}
              onChange={(e) => setNote(e.target.value.slice(0, 200))}
              placeholder="如：骑手取消超限，补偿无门槛券安抚客户"
              className="bg-[#121212] border-[#2A2A2E] text-xs text-white min-h-[64px] resize-none focus-visible:ring-[#7F00FF]"
            />
            <div className="text-right text-[10px] text-[#4B5563] mt-1">{note.length}/200</div>
          </div>

          <p className="text-[11px] text-[#6B7280] leading-relaxed px-1">
            发券补偿不退款，订单继续履约；券将直接发放至该客户账户。
          </p>
        </div>

        <DialogFooter className="p-5 pt-3 border-t border-[#2A2A2E] gap-2">
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            className="flex-1 h-10 bg-transparent border-[#2A2A2E] text-[#9CA3AF] hover:bg-[#1F1F23] hover:text-white text-xs"
          >
            取消
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!selectedCoupon || submitting}
            className={cn(
              "flex-1 h-10 text-xs font-medium",
              "bg-[#7F00FF] hover:bg-[#6B00DB] text-white",
              "disabled:bg-[#2A2A2E] disabled:text-[#6B7280]"
            )}
          >
            {submitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                发放中...
              </>
            ) : (
              <>确认发券</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
