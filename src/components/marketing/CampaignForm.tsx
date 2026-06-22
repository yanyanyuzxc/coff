import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { AudienceFilter, defaultAudienceConfig, type AudienceConfig } from "./AudienceFilter";
import { toast } from "@/hooks/use-toast";
import {
  useCoupons,
  useCreateCampaign,
  useUpdateCampaign,
  type CampaignItem,
  type CreateCampaignPayload,
} from "@/hooks/use-marketing";
import { parseAudienceConfig } from "./audience-config";

const segmentLabels: Record<string, string> = {
  new: "新用户", active: "活跃老客", sleeping: "沉睡用户", lost: "流失用户", all: "全部用户",
};

type TriggerType =
  | "immediate"
  | "scheduled"
  | "on_user_registered"
  | "on_low_rating_received";

const triggerOptions: { value: TriggerType; label: string; desc: string }[] = [
  { value: "immediate",              label: "立即发放",       desc: "启动后立即按人群圈选一次性发券" },
  { value: "scheduled",              label: "定时发放",       desc: "到达「开始时间」后自动启动并按人群发一次" },
  { value: "on_user_registered",     label: "用户注册触发",   desc: "active 期间，每个新注册用户触达时发一张" },
  { value: "on_low_rating_received", label: "1-2 星差评触发", desc: "active 期间，每个被打 ≤2 星的用户触达时发一张" },
];

const isEventTrigger = (t: TriggerType) =>
  t === "on_user_registered" || t === "on_low_rating_received";

interface CampaignFormProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: CampaignItem | null;
}

const toStr = (n: number | null | undefined) => (n === null || n === undefined ? "" : String(n));

export function CampaignForm({ open, onOpenChange, editing }: CampaignFormProps) {
  const [form, setForm] = useState({
    name: "",
    couponId: "",
    targetSegment: "all",
    targetCount: "0",
    startAt: "",
    endAt: "",
  });
  const [triggerType, setTriggerType] = useState<TriggerType>("immediate");
  const [audience, setAudience] = useState<AudienceConfig>(defaultAudienceConfig);

  useEffect(() => {
    if (open) {
      setForm({
        name: editing?.name ?? "",
        couponId: editing?.couponId ?? "",
        targetSegment: editing?.targetSegment ?? "all",
        targetCount: String(editing?.targetCount ?? "0"),
        startAt: editing?.startAt?.slice(0, 16) ?? "",
        endAt: editing?.endAt?.slice(0, 16) ?? "",
      });
      setTriggerType((editing?.triggerType as TriggerType) ?? "immediate");
      setAudience(
        editing
          ? {
              tags: editing.audienceTags ?? [],
              recencyMin: toStr(editing.recencyMin),
              recencyMax: toStr(editing.recencyMax),
              frequencyMin: toStr(editing.frequencyMin),
              frequencyMax: toStr(editing.frequencyMax),
              monetaryMin: toStr(editing.monetaryMin),
              monetaryMax: toStr(editing.monetaryMax),
            }
          : defaultAudienceConfig,
      );
    }
  }, [open, editing]);

  const { data: couponsData } = useCoupons();
  const activeCoupons = (couponsData?.items ?? []).filter((c) => c.status === "active");
  const productCoupons = activeCoupons.filter((c) => c.category === "product");
  const deliveryCoupons = activeCoupons.filter((c) => c.category === "delivery");

  const createMutation = useCreateCampaign();
  const updateMutation = useUpdateCampaign();
  const isPending = createMutation.isPending || updateMutation.isPending;

  const handleSubmit = () => {
    const payload: CreateCampaignPayload = {
      name: form.name,
      couponId: form.couponId || null,
      triggerType,
      targetSegment: form.targetSegment,
      targetCount: Number(form.targetCount),
      startAt: form.startAt ? new Date(form.startAt).toISOString() : null,
      endAt: form.endAt ? new Date(form.endAt).toISOString() : null,
      ...parseAudienceConfig(audience),
    };

    const onSuccess = () => {
      onOpenChange(false);
      toast({ title: editing ? "活动已更新" : "活动已创建" });
    };
    const onError = (e: Error) =>
      toast({ title: "操作失败", description: e.message, variant: "destructive" });

    if (editing?.id) {
      updateMutation.mutate({ id: editing.id, payload }, { onSuccess, onError });
    } else {
      createMutation.mutate(payload, { onSuccess, onError });
    }
  };

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full max-w-[520px] sm:max-w-[520px] bg-card border-border p-0 flex flex-col">
        <SheetHeader className="px-6 pt-6 pb-4">
          <SheetTitle className="text-foreground">{editing ? "编辑活动" : "创建营销活动"}</SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1 px-6 pb-6">
          <div className="space-y-6 pr-2">
            {/* ── 基础配置 ── */}
            <section className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">基础配置</h3>
              <div>
                <Label className="text-xs">活动名称</Label>
                <Input className="mt-1 h-9 text-sm bg-background" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
              </div>
              <div>
                <Label className="text-xs">关联券种</Label>
                <Select value={form.couponId} onValueChange={(v) => setForm({ ...form, couponId: v })}>
                  <SelectTrigger className="mt-1 h-9 text-sm bg-background"><SelectValue placeholder="选择券种" /></SelectTrigger>
                  <SelectContent>
                    {productCoupons.length > 0 && (
                      <SelectGroup>
                        <SelectLabel className="text-[10px] text-muted-foreground">商品券</SelectLabel>
                        {productCoupons.map((c) => (
                          <SelectItem key={c.id} value={c.id} className="max-w-[440px] truncate">{c.name}</SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                    {deliveryCoupons.length > 0 && (
                      <SelectGroup>
                        <SelectLabel className="text-[10px] text-muted-foreground">配送券</SelectLabel>
                        {deliveryCoupons.map((c) => (
                          <SelectItem key={c.id} value={c.id} className="max-w-[440px] truncate">{c.name}</SelectItem>
                        ))}
                      </SelectGroup>
                    )}
                  </SelectContent>
                </Select>
                <p className="text-[11px] text-muted-foreground mt-1.5 leading-relaxed">
                  发出的券会自动按类型生效：一单最多用商品券 1 张 + 配送券 1 张。
                </p>
              </div>
              <div>
                <Label className="text-xs">快捷人群分层</Label>
                <Select value={form.targetSegment} onValueChange={(v) => setForm({ ...form, targetSegment: v })}>
                  <SelectTrigger className="mt-1 h-9 text-sm bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {Object.entries(segmentLabels).map(([k, v]) => (
                      <SelectItem key={k} value={k}>{v}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label className="text-xs">目标人数</Label>
                <Input className="mt-1 h-9 text-sm bg-background" type="number" value={form.targetCount} onChange={(e) => setForm({ ...form, targetCount: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">开始时间</Label>
                  <Input className="mt-1 h-9 text-sm bg-background" type="datetime-local" value={form.startAt} onChange={(e) => setForm({ ...form, startAt: e.target.value })} />
                </div>
                <div>
                  <Label className="text-xs">结束时间</Label>
                  <Input className="mt-1 h-9 text-sm bg-background" type="datetime-local" value={form.endAt} onChange={(e) => setForm({ ...form, endAt: e.target.value })} />
                </div>
              </div>
            </section>

            <Separator className="bg-border/50" />

            {/* ── 触发机制 ── */}
            <section className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">触发机制</h3>
              <RadioGroup value={triggerType} onValueChange={(v) => setTriggerType(v as TriggerType)} className="space-y-2">
                {triggerOptions.map((opt) => (
                  <label
                    key={opt.value}
                    className={`flex items-start gap-3 rounded-md border px-3 py-2.5 cursor-pointer transition-all
                      ${triggerType === opt.value ? "border-primary bg-primary/10" : "border-border bg-background hover:border-primary/40"}`}
                  >
                    <RadioGroupItem value={opt.value} className="mt-0.5 shrink-0" />
                    <div>
                      <span className="text-sm font-medium">{opt.label}</span>
                      <p className="text-xs text-muted-foreground mt-0.5">{opt.desc}</p>
                    </div>
                  </label>
                ))}
              </RadioGroup>
              {isEventTrigger(triggerType) && (
                <p className="text-[11px] leading-relaxed text-amber-400/90 bg-amber-500/5 border border-amber-500/20 rounded px-2.5 py-2">
                  事件触发型活动启动后等待事件，不进行批量发券；下方人群圈选仅作为运营标注保留。
                </p>
              )}
            </section>

            <Separator className="bg-border/50" />
            <AudienceFilter value={audience} onChange={setAudience} />
          </div>
        </ScrollArea>

        <div className="p-4 border-t border-border">
          <Button className="w-full" onClick={handleSubmit} disabled={!form.name || isPending}>
            {isPending ? "提交中..." : editing ? "保存修改" : "创建活动"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
