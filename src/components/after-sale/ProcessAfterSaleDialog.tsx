import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Label } from "@/components/ui/label";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import {
  useProcessAfterSale,
  type ProcessAction,
  type Responsibility,
} from "@/hooks/use-after-sales";

interface RespOption {
  value: Responsibility;
  title: string;
  desc: string;
}

// reissue：三选一（不含共担）
const REISSUE_RESP: RespOption[] = [
  {
    value: "logistics",
    title: "物流责任",
    desc:
      "打上物流责任标签。期末结算日给商家的“5元制作费”照常发放，不予扣款；总部向跑腿平台发起对应餐损索赔。",
  },
  {
    value: "platform",
    title: "平台兜底",
    desc: "打上总部营销损耗标签。给商家的“5元制作费”正常发放，由总部大盘承担此次补发损耗。",
  },
  {
    value: "merchant",
    title: "门店责任",
    desc:
      "打上门店责任标签。补发新单在收付通里不触发总部垫资，商家该单制作费记为 0（义务劳动）；补发所消耗的物料供价及新配送费全额记为该门店对总部的账期负债。系统向商家端同步下发扣款通知，并触发 48 小时申诉倒计时。",
  },
];

// refund：四选一
const REFUND_RESP: RespOption[] = [
  {
    value: "merchant",
    title: "门店责任退款",
    desc:
      "因门店做错全额退款。收付通期末记账：期末结算单中扣回该门店的 5 元制作费；同时扣除对应的供应链物料供价（成本+0.3），打上「原物料报废赔偿金」标签记给供应链公司，不计入进项采购；并扣除该单总部的真实配送费。若此单已过收付通账期，系统自动调用收付通【分账回退 API】或从其他在途正常资金中优先逆向划扣。",
  },
  {
    value: "logistics",
    title: "物流责任退款",
    desc:
      "外部物流导致全额退款。门店无责，商家的 5 元制作费 与供应链的（成本+0.3）正常记账保留；该单总成本与配送费转化为总部对跑腿平台的应收索赔账。",
  },
  {
    value: "platform",
    title: "平台兜底退款",
    desc:
      "客情维护或系统故障退款。商家得 5 元，供应链得（成本+0.3），全部成本与运费由总部自由账户全额账承担，计入总部营销损耗。",
  },
  {
    value: "merchant_rider_shared",
    title: "骑手与门店共同责任退款",
    desc: "双方各打五十大板。总部向物流发起 50% 索赔；期末账单中扣除门店 50% 的制作费、物料费与运费。",
  },
];

interface Props {
  ticketId: string | null;
  ticketNo?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function ProcessAfterSaleDialog({ ticketId, ticketNo, open, onOpenChange }: Props) {
  const [action, setAction] = useState<ProcessAction | "">("");
  const [responsibility, setResponsibility] = useState<Responsibility | "">("");
  const processMutation = useProcessAfterSale();

  // 每次打开重置；切换动作时清空定责
  useEffect(() => {
    if (open) {
      setAction("");
      setResponsibility("");
    }
  }, [open]);

  const respOptions = action === "reissue" ? REISSUE_RESP : action === "refund" ? REFUND_RESP : [];

  // 提交可用条件：reject 直接可提交；reissue/refund 必须选定责
  const canSubmit =
    action === "reject" || (!!action && action !== "reject" && !!responsibility);

  const handleSubmit = () => {
    if (!ticketId || !action || !canSubmit) return;
    processMutation.mutate(
      {
        ticketId,
        payload: {
          action,
          responsibility: action === "reject" ? undefined : (responsibility as Responsibility),
        },
      },
      {
        onSuccess: (res) => {
          toast.success(res.message || "处理成功");
          onOpenChange(false);
        },
        onError: (e: Error) => toast.error(e.message || "处理失败"),
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[85vh] overflow-y-auto bg-[#121212] border-[#333]">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            客诉处理 · <span className="font-mono text-primary">{ticketNo}</span>
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            请先选择处理动作，再完成对应分支的财务记账定责。
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-4">
          {/* 处理动作 */}
          <div className="space-y-2">
            <Label className="text-xs font-semibold text-foreground">处理动作</Label>
            <RadioGroup
              value={action}
              onValueChange={(v) => {
                setAction(v as ProcessAction);
                setResponsibility("");
              }}
              className="flex flex-wrap gap-x-6 gap-y-2"
            >
              {[
                { v: "reissue", l: "同意并原单补发" },
                { v: "refund", l: "退款处理" },
                { v: "reject", l: "拒绝驳回" },
              ].map((o) => (
                <div key={o.v} className="flex items-center gap-2">
                  <RadioGroupItem value={o.v} id={`act-${o.v}`} className="border-primary text-primary" />
                  <Label htmlFor={`act-${o.v}`} className="cursor-pointer text-sm text-foreground">
                    {o.l}
                  </Label>
                </div>
              ))}
            </RadioGroup>
          </div>

          {/* 动态：reissue/refund 定责区 */}
          {(action === "reissue" || action === "refund") && (
            <div className="space-y-2">
              <Label className="text-xs font-semibold text-foreground">
                {action === "reissue" ? "财务对账记定责" : "财务反向追偿记账"}{" "}
                <span className="text-red-400">
                  *{action === "reissue" ? "三选一必选" : "四选一必选"}
                </span>
              </Label>
              <RadioGroup
                value={responsibility}
                onValueChange={(v) => setResponsibility(v as Responsibility)}
                className="max-h-[42vh] space-y-2 overflow-y-auto pr-1"
              >
                {respOptions.map((opt) => {
                  const selected = responsibility === opt.value;
                  return (
                    <label
                      key={opt.value}
                      htmlFor={`resp-${opt.value}`}
                      className={cn(
                        "flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors",
                        selected
                          ? "border-primary/60 bg-primary/10"
                          : "border-[#333] bg-[#161616] hover:border-[#444]"
                      )}
                    >
                      <RadioGroupItem
                        value={opt.value}
                        id={`resp-${opt.value}`}
                        className="mt-0.5 border-primary text-primary"
                      />
                      <div className="space-y-1">
                        <div className="text-sm font-medium text-foreground">{opt.title}</div>
                        <div className="text-xs leading-relaxed text-muted-foreground">{opt.desc}</div>
                      </div>
                    </label>
                  );
                })}
              </RadioGroup>
            </div>
          )}

          {/* reject：隐藏定责区，固定提示 */}
          {action === "reject" && (
            <div className="rounded-lg border border-[#333] bg-[#161616] px-4 py-3 text-xs leading-relaxed text-muted-foreground">
              已拒绝用户的售后申请。记账逻辑：维持原单正常结算，不产生任何账单与收付通标签变更。
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button
            variant="outline"
            className="border-[#333]"
            onClick={() => onOpenChange(false)}
            disabled={processMutation.isPending}
          >
            取消
          </Button>
          <Button
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={!canSubmit || processMutation.isPending}
            onClick={handleSubmit}
          >
            {processMutation.isPending ? "提交中..." : "提交处理"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
