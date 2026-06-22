import { useState } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { Loader2, Inbox } from "lucide-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useSendCoupon, type UserSegment, SEGMENT_COLORS } from "@/hooks/use-users";
import { useCoupons, type CouponItem } from "@/hooks/use-marketing";

const categoryLabels: Record<string, string> = { product: "商品券", delivery: "配送券" };

interface CouponDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  segment: UserSegment | null;
}

export function CouponDialog({ open, onOpenChange, segment }: CouponDialogProps) {
  const [selectedCoupon, setSelectedCoupon] = useState<string>("");

  const { data: couponData, isLoading: loadingCoupons } = useCoupons(1, 100);
  const couponOptions = (couponData?.items ?? []).filter((c) => c.status === "active");
  const groupedOptions: { key: "product" | "delivery"; label: string; items: CouponItem[] }[] = [
    { key: "product", label: "商品券", items: couponOptions.filter((c) => c.category === "product") },
    { key: "delivery", label: "配送券", items: couponOptions.filter((c) => c.category === "delivery") },
  ].filter((g) => g.items.length > 0);
  const sendCoupon = useSendCoupon();

  const handleSubmit = () => {
    if (!selectedCoupon || !segment) return;
    const coupon = couponOptions.find((c) => c.id === selectedCoupon);
    sendCoupon.mutate(
      { segmentId: segment.id, couponTemplateId: selectedCoupon },
      {
        onSuccess: (res) => {
          toast.success("营销指令已下达！", {
            description: `已向 ${res.sentCount.toLocaleString()} 名${segment.name}派送「${coupon?.name}」`,
            style: { background: "#0A0A0A", border: "1px solid #7F00FF", color: "#FFFFFF" },
            duration: 4000,
          });
          handleClose();
        },
        onError: () => {
          toast.error("发放失败，请稍后重试");
        },
      }
    );
  };

  const handleClose = () => {
    setSelectedCoupon("");
    onOpenChange(false);
  };

  const segmentColor = segment ? (SEGMENT_COLORS[segment.id] ?? "#7c3aed") : "#7c3aed";

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="bg-[#0A0A0A]/95 backdrop-blur-xl border-[#2A2A2E] sm:max-w-md p-0 overflow-hidden">
        {/* Header */}
        <DialogHeader className="p-5 pb-3 border-b border-[#2A2A2E]">
          <DialogTitle className="text-base font-semibold text-white">
            针对【<span style={{ color: segmentColor }}>{segment?.name}</span>】精准营销
          </DialogTitle>
        </DialogHeader>

        <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto">
          {/* 统计信息 */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-[#1A1A1A] border border-[#2A2A2E]">
            <span className="text-xs text-[#9CA3AF]">目标用户</span>
            <div className="flex items-center gap-2">
              <span className="font-mono text-lg font-black text-white tabular-nums">
                {segment?.count.toLocaleString()}
              </span>
              <span className="text-xs text-[#6B7280]">人</span>
            </div>
          </div>

          {/* 券种选择 */}
          <div>
            <h4 className="text-[10px] text-[#6B7280] uppercase tracking-wider mb-2">选择营销券种</h4>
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
                          <RadioGroupItem value={coupon.id} id={coupon.id} className="peer sr-only" />
                          <Label
                            htmlFor={coupon.id}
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

          <p className="text-[11px] text-[#6B7280] leading-relaxed px-1">
            发出的券会自动按类型生效：一单最多用商品券 1 张 + 配送券 1 张。
          </p>
        </div>

        {/* Footer */}
        <DialogFooter className="p-5 pt-3 border-t border-[#2A2A2E] gap-2">
          <Button
            variant="outline"
            onClick={handleClose}
            className="flex-1 h-10 bg-transparent border-[#2A2A2E] text-[#9CA3AF] hover:bg-[#1F1F23] hover:text-white text-xs"
          >
            取消
          </Button>
          <Button
            onClick={handleSubmit}
            disabled={!selectedCoupon || sendCoupon.isPending}
            className={cn(
              "flex-1 h-10 text-xs font-medium",
              "bg-[#7F00FF] hover:bg-[#6B00DB] text-white",
              "disabled:bg-[#2A2A2E] disabled:text-[#6B7280]"
            )}
          >
            {sendCoupon.isPending ? (
              <>
                <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />
                发放中...
              </>
            ) : (
              <>立即发放</>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
