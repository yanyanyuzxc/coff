import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { toast } from "@/hooks/use-toast";
import { useQuery } from "@tanstack/react-query";
import request from "@/lib/request";
import { useStores } from "@/hooks/use-stores";
import {
  useCreateCoupon,
  useUpdateCoupon,
  type CouponItem,
  type CreateCouponPayload,
} from "@/hooks/use-marketing";

interface CouponDrawerProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  editing?: CouponItem | null;
}

type ValidityMode = "days" | "range";
type CouponCategory = "product" | "delivery";

export function CouponDrawer({ open, onOpenChange, editing }: CouponDrawerProps) {
  const [name, setName] = useState("");
  const [category, setCategory] = useState<CouponCategory>("product");
  const [type, setType] = useState("fixed");
  const [value, setValue] = useState("");
  const [minOrder, setMinOrder] = useState("");
  const [validityMode, setValidityMode] = useState<ValidityMode>("days");
  const [validDays, setValidDays] = useState("7");
  const [dateStart, setDateStart] = useState("");
  const [dateEnd, setDateEnd] = useState("");
  const [totalQuota, setTotalQuota] = useState("");
  const [perUserLimit, setPerUserLimit] = useState("1");
  const [storeScope, setStoreScope] = useState<"all" | "specific">("all");
  const [selectedStoreIds, setSelectedStoreIds] = useState<string[]>([]);
  const [skuScope, setSkuScope] = useState<"all" | "include" | "exclude">("all");
  const [selectedSkuIds, setSelectedSkuIds] = useState<string[]>([]);

  const { stores } = useStores();

  const { data: products = [] } = useQuery<{ id: string; name: string }[]>({
    queryKey: ["supply", "products"],
    queryFn: () => request.get("/supply/products"),
  });

  const createMutation = useCreateCoupon();
  const updateMutation = useUpdateCoupon();

  useEffect(() => {
    if (open) {
      if (editing) {
        setName(editing.name);
        setCategory((editing.category as CouponCategory) ?? "product");
        setType(editing.type);
        setValue(String(editing.value));
        setMinOrder(String(editing.minOrder ?? ""));
        setValidDays(String(editing.validDays ?? 7));
        setTotalQuota(String(editing.totalQuota ?? ""));
        setValidityMode((editing.validityMode as ValidityMode) ?? "days");
        setDateStart(editing.validityDateStart?.slice(0, 10) ?? "");
        setDateEnd(editing.validityDateEnd?.slice(0, 10) ?? "");
        setPerUserLimit(String(editing.perUserLimit ?? 1));
        setStoreScope((editing.storeScope as "all" | "specific") ?? "all");
        setSelectedStoreIds(editing.storeIds ?? []);
        setSkuScope((editing.skuScope as "all" | "include" | "exclude") ?? "all");
        setSelectedSkuIds(editing.skuIds ?? []);
      } else {
        setName(""); setCategory("product"); setType("fixed"); setValue(""); setMinOrder("");
        setValidDays("7"); setDateStart(""); setDateEnd("");
        setTotalQuota(""); setPerUserLimit("1");
        setStoreScope("all"); setSelectedStoreIds([]);
        setSkuScope("all"); setSelectedSkuIds([]);
        setValidityMode("days");
      }
    }
  }, [open, editing]);

  const buildPayload = (): CreateCouponPayload => ({
    name,
    type,
    category,
    value: Number(value),
    minOrder: minOrder ? Number(minOrder) : 0,
    validityMode,
    validDays: validityMode === "days" ? Number(validDays) : null,
    validityDateStart: validityMode === "range" && dateStart ? new Date(dateStart).toISOString() : null,
    validityDateEnd: validityMode === "range" && dateEnd ? new Date(dateEnd).toISOString() : null,
    totalQuota: totalQuota ? Number(totalQuota) : null,
    perUserLimit: Number(perUserLimit),
    allowStacking: null,
    storeScope,
    storeIds: storeScope === "specific" ? selectedStoreIds : [],
    skuScope,
    skuIds: skuScope !== "all" ? selectedSkuIds : [],
  });

  const handleSubmit = () => {
    const payload = buildPayload();
    if (editing) {
      updateMutation.mutate(
        { id: editing.id, payload },
        {
          onSuccess: () => { onOpenChange(false); toast({ title: "券模板已更新" }); },
          onError: (e) => toast({ title: "操作失败", description: e.message, variant: "destructive" }),
        }
      );
    } else {
      createMutation.mutate(payload, {
        onSuccess: () => { onOpenChange(false); toast({ title: "券模板已创建" }); },
        onError: (e) => toast({ title: "操作失败", description: e.message, variant: "destructive" }),
      });
    }
  };

  const toggleStore = (id: string) => {
    setSelectedStoreIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const toggleSku = (id: string) => {
    setSelectedSkuIds((prev) => (prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id]));
  };

  const isPending = createMutation.isPending || updateMutation.isPending;

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-full max-w-[480px] sm:max-w-[480px] bg-card border-border p-0 flex flex-col">
        <SheetHeader className="px-6 pt-6 pb-4">
          <SheetTitle className="text-foreground">{editing ? "编辑券模板" : "新建券模板"}</SheetTitle>
        </SheetHeader>

        <ScrollArea className="flex-1 px-6 pb-6">
          <div className="space-y-6 pr-2">
            {/* ── 基础信息 ── */}
            <section className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">基础信息</h3>
              <div>
                <Label className="text-xs">
                  分类 <span className="text-destructive">*</span>
                </Label>
                <RadioGroup
                  value={category}
                  onValueChange={(v) => setCategory(v as CouponCategory)}
                  className="mt-1.5 grid grid-cols-2 gap-2"
                >
                  {([
                    { value: "product", label: "商品券", desc: "用于抵扣商品金额" },
                    { value: "delivery", label: "配送券", desc: "用于抵扣配送费" },
                  ] as const).map((opt) => (
                    <label
                      key={opt.value}
                      className={`flex items-start gap-2 rounded-md border px-3 py-2 cursor-pointer transition-all
                        ${category === opt.value ? "border-primary bg-primary/10" : "border-border bg-background hover:border-primary/40"}`}
                    >
                      <RadioGroupItem value={opt.value} className="mt-0.5 shrink-0" />
                      <div>
                        <span className="text-sm font-medium">{opt.label}</span>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{opt.desc}</p>
                      </div>
                    </label>
                  ))}
                </RadioGroup>
              </div>
              <div>
                <Label className="text-xs">券名称</Label>
                <Input className="mt-1 h-9 text-sm bg-background" value={name} onChange={(e) => setName(e.target.value)} placeholder="如：新人满30减10" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">类型</Label>
                  <Select value={type} onValueChange={setType}>
                    <SelectTrigger className="mt-1 h-9 text-sm bg-background"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fixed">满减</SelectItem>
                      <SelectItem value="discount">折扣</SelectItem>
                      <SelectItem value="freebie">赠品</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label className="text-xs">{type === "discount" ? "折扣值" : "面额 (¥)"}</Label>
                  <Input className="mt-1 h-9 text-sm bg-background" type="number" value={value} onChange={(e) => setValue(e.target.value)} placeholder={type === "discount" ? "如 8.5" : "如 10"} />
                </div>
              </div>
            </section>

            {/* ── 适用范围 ── */}
            <section className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">适用范围</h3>
              <div>
                <Label className="text-xs">门店限制</Label>
                <Select value={storeScope} onValueChange={(v) => setStoreScope(v as "all" | "specific")}>
                  <SelectTrigger className="mt-1 h-9 text-sm bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全场可用</SelectItem>
                    <SelectItem value="specific">指定门店可用</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {storeScope === "specific" && (
                <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-auto rounded border border-border bg-background p-2">
                  {stores.map((s) => (
                    <label key={s.id} className="flex items-center gap-1.5 text-xs cursor-pointer hover:text-primary transition-colors">
                      <Checkbox checked={selectedStoreIds.includes(s.id)} onCheckedChange={() => toggleStore(s.id)} className="h-3.5 w-3.5" />
                      {s.name}
                    </label>
                  ))}
                </div>
              )}

              <Separator className="bg-border/50" />

              <div>
                <Label className="text-xs">商品限制</Label>
                <Select value={skuScope} onValueChange={(v) => setSkuScope(v as "all" | "include" | "exclude")}>
                  <SelectTrigger className="mt-1 h-9 text-sm bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">全场通用</SelectItem>
                    <SelectItem value="include">指定 SKU 可用</SelectItem>
                    <SelectItem value="exclude">指定 SKU 排除</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {skuScope !== "all" && (
                <div className="grid grid-cols-2 gap-1.5 max-h-32 overflow-auto rounded border border-border bg-background p-2">
                  {products.map((p) => (
                    <label key={p.id} className="flex items-center gap-1.5 text-xs cursor-pointer hover:text-primary transition-colors">
                      <Checkbox checked={selectedSkuIds.includes(p.id)} onCheckedChange={() => toggleSku(p.id)} className="h-3.5 w-3.5" />
                      {p.name}
                    </label>
                  ))}
                </div>
              )}
            </section>

            {/* ── 使用规则 ── */}
            <section className="rounded-lg border border-border bg-muted/30 p-4 space-y-3">
              <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">使用规则</h3>
              <div>
                <Label className="text-xs">
                  {category === "delivery" ? "订单配送费门槛 (¥)" : "最低消费额 (¥)"}
                </Label>
                <Input
                  className="mt-1 h-9 text-sm bg-background"
                  type="number"
                  value={minOrder}
                  onChange={(e) => setMinOrder(e.target.value)}
                  placeholder={category === "delivery" ? "如：配送费满 5 元才能用" : "0 表示无门槛"}
                />
              </div>
              <div className="rounded-md border border-border bg-background/60 px-3 py-2">
                <div className="text-xs text-muted-foreground leading-relaxed">
                  <span className="text-foreground/80 font-medium">叠加规则</span>：
                  叠加规则改为按券类型自动管理 —— 一单最多可用「商品券 1 张 + 配送券 1 张」。
                </div>
              </div>

              <Separator className="bg-border/50" />

              <div>
                <Label className="text-xs">有效期模式</Label>
                <Select value={validityMode} onValueChange={(v) => setValidityMode(v as ValidityMode)}>
                  <SelectTrigger className="mt-1 h-9 text-sm bg-background"><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="days">领取后 X 天有效</SelectItem>
                    <SelectItem value="range">固定日期范围</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              {validityMode === "days" ? (
                <div>
                  <Label className="text-xs">有效天数</Label>
                  <Input className="mt-1 h-9 text-sm bg-background" type="number" value={validDays} onChange={(e) => setValidDays(e.target.value)} />
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="text-xs">开始日期</Label>
                    <Input className="mt-1 h-9 text-sm bg-background" type="date" value={dateStart} onChange={(e) => setDateStart(e.target.value)} />
                  </div>
                  <div>
                    <Label className="text-xs">结束日期</Label>
                    <Input className="mt-1 h-9 text-sm bg-background" type="date" value={dateEnd} onChange={(e) => setDateEnd(e.target.value)} />
                  </div>
                </div>
              )}

              <Separator className="bg-border/50" />

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="text-xs">发行总量</Label>
                  <Input className="mt-1 h-9 text-sm bg-background" type="number" value={totalQuota} onChange={(e) => setTotalQuota(e.target.value)} placeholder="不限" />
                </div>
                <div>
                  <Label className="text-xs">单人限领上限</Label>
                  <Input className="mt-1 h-9 text-sm bg-background" type="number" value={perUserLimit} onChange={(e) => setPerUserLimit(e.target.value)} placeholder="1" />
                </div>
              </div>
            </section>
          </div>
        </ScrollArea>

        <div className="p-4 border-t border-border">
          <Button className="w-full" onClick={handleSubmit} disabled={!name || !value || isPending}>
            {isPending ? "提交中..." : editing ? "保存修改" : "创建券模板"}
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
