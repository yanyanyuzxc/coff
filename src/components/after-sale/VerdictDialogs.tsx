import { useState, useEffect } from "react";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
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
import { Button } from "@/components/ui/button";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { useAppealVerdict, type Verdict } from "@/hooks/use-after-sales";

// 改判二选一选项（撤销扣款 + 释放计发，差异在费用归口）
const OVERTURN_OPTIONS: { value: Extract<Verdict, "overturn_logistics" | "overturn_platform">; title: string; desc: string }[] = [
  {
    value: "overturn_logistics",
    title: "改判为物流责任结案",
    desc:
      "撤销对该加盟门店的扣款处罚。系统在期末结算单中重新释放并计发商家该单的 5 元制作费与物料费，抹除门店待付的划扣冻款记录；同时该笔费用标签变更为「外部跑腿平台应收索赔账目」，由总部于期末向跑腿公司开票索赔。",
  },
  {
    value: "overturn_platform",
    title: "改判为平台兜底结案",
    desc:
      "撤销对该加盟门店的扣款处罚。重新释放并计发商家该单的 5 元制作费与物料费；系统自动将这笔损失标签变更为「总部大盘营销/客情损耗」，由总部利润对账承担扣。",
  },
];

/** 改判弹窗（二选一必选） */
export function OverturnDialog({
  penaltyId,
  orderNumber,
  open,
  onOpenChange,
}: {
  penaltyId: string | null;
  orderNumber?: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [choice, setChoice] = useState<"overturn_logistics" | "overturn_platform" | "">("");
  const verdictMutation = useAppealVerdict();

  useEffect(() => {
    if (open) setChoice("");
  }, [open]);

  const handleSubmit = () => {
    if (!penaltyId || !choice) return;
    verdictMutation.mutate(
      { penaltyId, payload: { verdict: choice } },
      {
        onSuccess: () => {
          toast.success("已改判");
          onOpenChange(false);
        },
        onError: (e: Error) => toast.error(e.message || "改判失败"),
      }
    );
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg bg-[#121212] border-[#333]">
        <DialogHeader>
          <DialogTitle className="text-foreground">
            改判财务分流 · <span className="font-mono text-primary">{orderNumber}</span>
          </DialogTitle>
          <DialogDescription className="text-muted-foreground">
            请精确选择费用归口，用于期末对账跑批（二选一必选）。
          </DialogDescription>
        </DialogHeader>

        <RadioGroup
          value={choice}
          onValueChange={(v) => setChoice(v as typeof choice)}
          className="space-y-2"
        >
          {OVERTURN_OPTIONS.map((opt) => {
            const selected = choice === opt.value;
            return (
              <label
                key={opt.value}
                htmlFor={`ov-${opt.value}`}
                className={cn(
                  "flex cursor-pointer gap-3 rounded-lg border p-3 transition-colors",
                  selected ? "border-primary/60 bg-primary/10" : "border-[#333] bg-[#161616] hover:border-[#444]"
                )}
              >
                <RadioGroupItem value={opt.value} id={`ov-${opt.value}`} className="mt-0.5 border-primary text-primary" />
                <div className="space-y-1">
                  <div className="text-sm font-medium text-foreground">{opt.title}</div>
                  <div className="text-xs leading-relaxed text-muted-foreground">{opt.desc}</div>
                </div>
              </label>
            );
          })}
        </RadioGroup>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" className="border-[#333]" onClick={() => onOpenChange(false)} disabled={verdictMutation.isPending}>
            取消
          </Button>
          <Button
            className="bg-primary text-primary-foreground hover:bg-primary/90"
            disabled={!choice || verdictMutation.isPending}
            onClick={handleSubmit}
          >
            {verdictMutation.isPending ? "提交中..." : "确认改判"}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

/** 维持原判二次确认 */
export function UpholdConfirm({
  penaltyId,
  open,
  onOpenChange,
}: {
  penaltyId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const verdictMutation = useAppealVerdict();

  const handle = () => {
    if (!penaltyId) return;
    verdictMutation.mutate(
      { penaltyId, payload: { verdict: "uphold" } },
      {
        onSuccess: () => {
          toast.success("已维持原判，扣款确认");
          onOpenChange(false);
        },
        onError: (e: Error) => toast.error(e.message || "操作失败"),
      }
    );
  };

  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent className="bg-[#121212] border-[#333]">
        <AlertDialogHeader>
          <AlertDialogTitle className="text-foreground">维持原判 · 确认扣款</AlertDialogTitle>
          <AlertDialogDescription className="text-muted-foreground">
            商家申诉不成立。该笔门店责任扣款将在期末结算单中正常划扣（制作费追回 / 物料费 / 二次配送费），并解除挂账锁。此操作不可恢复，确认继续？
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel className="border-[#333]">取消</AlertDialogCancel>
          <AlertDialogAction
            className="bg-red-500 text-white hover:bg-red-600"
            disabled={verdictMutation.isPending}
            onClick={(e) => {
              e.preventDefault();
              handle();
            }}
          >
            {verdictMutation.isPending ? "提交中..." : "确认扣款"}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
