import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeft, Warehouse, PackagePlus, Truck, FileText, Plus, Printer, HelpCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { toast } from "sonner";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { useMaterials } from "@/hooks/use-supply-sku";
import { DeadlineDialog } from "@/components/supply/DeadlineDialog";
import { ERROR_CODES, isApiError } from "@/lib/request";
import {
  useHqInventory, useAdjustHqInventory,
  useHqInbounds, useCreateHqInbound,
  useHqOutbounds, useShipHqOutbound, useFetchDeliveryNote,
  useDirectSupplyLedger,
  type HqInventoryItem, type DeliveryNote,
} from "@/hooks/use-supply-hq-warehouse";

function StockOverview() {
  const [adjustOpen, setAdjustOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState<HqInventoryItem | null>(null);
  const [adjustQty, setAdjustQty] = useState("");
  const [adjustReason, setAdjustReason] = useState("");

  const { data: inventory = [], isLoading } = useHqInventory();
  const adjustMutation = useAdjustHqInventory();

  const handleAdjust = () => {
    if (!selectedItem || !adjustQty) return;
    adjustMutation.mutate(
      { inventoryId: selectedItem.id, actualQty: Number(adjustQty), reason: adjustReason || "手动盘点调整" },
      {
        onSuccess: () => {
          setAdjustOpen(false);
          setAdjustQty("");
          setAdjustReason("");
          toast.success("库存已调整");
        },
        onError: (e: Error) => {
          if (isApiError(e) && e.code === ERROR_CODES.CONCURRENT_CONFLICT) {
            toast.error("库存被其他人同时修改，请刷新重试");
          } else {
            toast.error("调整失败", { description: e.message });
          }
        },
      }
    );
  };

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto">
        <table className="w-full text-sm min-w-[640px]">
          <thead>
            <tr className="border-b border-border/30 text-muted-foreground text-left">
              <th className="py-3 px-3 font-medium">物料名称</th>
              <th className="py-3 px-3 font-medium">库存单位</th>
              <th className="py-3 px-3 font-medium text-right">当前库存/待配送</th>
              <th className="py-3 px-3 font-medium text-right">
                <span className="inline-flex items-center gap-1">
                  加权均价
                  <TooltipProvider delayDuration={200}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <HelpCircle className="w-3.5 h-3.5 text-muted-foreground/60 hover:text-muted-foreground cursor-help transition-colors" />
                      </TooltipTrigger>
                      <TooltipContent side="bottom" className="max-w-xs text-xs leading-relaxed">
                        <p className="font-medium mb-1">移动加权平均法</p>
                        <p>新均价 = (原库存量 × 原均价 + 本次入库量 × 本次单价折算) ÷ (原库存量 + 本次入库量)</p>
                        <p className="mt-1 text-muted-foreground">每次入库时自动重新计算。出库时仅减少库存数量，不影响均价。</p>
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </span>
              </th>
              <th className="py-3 px-3 font-medium text-center">操作</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="py-12 text-center text-muted-foreground">加载中...</td></tr>
            ) : inventory.length === 0 ? (
              <tr><td colSpan={6} className="py-12 text-center text-muted-foreground">暂无库存数据，请先完成采购入库</td></tr>
            ) : (
              inventory.map((item) => {
                return (
                  <tr key={item.id} className="border-b border-border/10 hover:bg-muted/5 transition-colors">
                    <td className="py-3 px-3 font-medium text-foreground max-w-[220px] truncate" title={item.materialName}>{item.materialName}</td>
                    <td className="py-3 px-3 text-muted-foreground">{item.unitUsage}</td>
                    <td className="py-3 px-3 text-right font-mono text-foreground">
                      {item.currentQty.toLocaleString()}
                      {item.pendingShipmentQty > 0 && (
                        <span className="text-amber-400">/{item.pendingShipmentQty.toLocaleString()}</span>
                      )}
                    </td>
                    <td className="py-3 px-3 text-right font-mono text-foreground">¥{item.weightedAvgPrice.toFixed(2)}</td>
                    <td className="py-3 px-3 text-center">
                      <Button
                        variant="ghost" size="sm" className="text-xs"
                        onClick={() => { setSelectedItem(item); setAdjustQty(String(item.currentQty)); setAdjustOpen(true); }}
                      >
                        盘点调整
                      </Button>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>

      <Dialog open={adjustOpen} onOpenChange={setAdjustOpen}>
        <DialogContent className="bg-card border-border">
          <DialogHeader><DialogTitle>手动库存调整</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              物料：{selectedItem?.materialName} | 当前库存：{selectedItem?.currentQty} {selectedItem?.unitUsage}
            </p>
            <div className="space-y-2">
              <Label>实际库存数量</Label>
              <Input type="number" value={adjustQty} onChange={(e) => setAdjustQty(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label>调整原因</Label>
              <Input value={adjustReason} onChange={(e) => setAdjustReason(e.target.value)} placeholder="如：盘点损耗、过期报废..." />
            </div>
            <Button onClick={handleAdjust} disabled={adjustMutation.isPending} className="w-full">
              {adjustMutation.isPending ? "提交中..." : "确认调整"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function InboundManagement() {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    materialId: "", supplier: "", qty: "", price: "", batchNo: "", prodDate: "", expiryDate: "",
  });

  const { data: materials = [] } = useMaterials();
  const { data: records = [], isLoading } = useHqInbounds();
  const inboundMutation = useCreateHqInbound();

  const selectedMaterial = materials.find((m) => m.id === form.materialId);

  const handleInbound = () => {
    if (!form.materialId || !form.qty || !form.price) return;
    inboundMutation.mutate(
      {
        materialId: form.materialId,
        supplier: form.supplier,
        purchaseQty: Number(form.qty),
        unitPrice: Number(form.price),
        batchNo: form.batchNo || null,
        // 后端字段为 LocalDateTime，需补零点时间且不带时区后缀（"yyyy-MM-ddTHH:mm:ss"）
        productionDate: form.prodDate ? `${form.prodDate}T00:00:00` : null,
        expiryDate: form.expiryDate ? `${form.expiryDate}T00:00:00` : null,
      },
      {
        onSuccess: () => {
          setOpen(false);
          setForm({ materialId: "", supplier: "", qty: "", price: "", batchNo: "", prodDate: "", expiryDate: "" });
          toast.success("入库成功", { description: "库存与加权均价已自动更新" });
        },
        onError: (e) => toast.error("入库失败", { description: e.message }),
      }
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex justify-end">
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger asChild>
            <Button size="sm"><Plus className="w-4 h-4 mr-1" />新增入库</Button>
          </DialogTrigger>
          <DialogContent className="bg-card border-border max-w-lg">
            <DialogHeader><DialogTitle>采购入库</DialogTitle></DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label>物料 (从 SKU 主数据选择)</Label>
                  <Button variant="ghost" size="sm" className="text-xs text-primary h-6 px-2" onClick={() => navigate("/supply/sku")}>
                    <Plus className="w-3 h-3 mr-1" />新增物料
                  </Button>
                </div>
                <Select value={form.materialId} onValueChange={(v) => setForm({ ...form, materialId: v })}>
                  <SelectTrigger><SelectValue placeholder="选择物料" /></SelectTrigger>
                  <SelectContent>
                    {materials.map((m) => <SelectItem key={m.id} value={m.id}>{m.name}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>

              {selectedMaterial && (
                <div className="rounded-md bg-muted/30 border border-border/30 p-3 grid grid-cols-2 gap-x-6 gap-y-1 text-xs">
                  <div className="flex justify-between"><span className="text-muted-foreground">采购单位</span><span className="text-foreground font-medium">{selectedMaterial.unitPurchase}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">消耗单位</span><span className="text-foreground font-medium">{selectedMaterial.unitUsage}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">MPU (最小包装)</span><span className="text-foreground font-medium">{selectedMaterial.minPackageUnit ?? "-"}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">换算率</span><span className="text-foreground font-medium">1{selectedMaterial.unitPurchase} = {selectedMaterial.conversionRate}{selectedMaterial.unitUsage}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">满载容量</span><span className="text-foreground font-medium">{selectedMaterial.fullCapacity ?? "-"}{selectedMaterial.unitUsage}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">分类</span><span className="text-foreground font-medium">{selectedMaterial.mainCategory}/{selectedMaterial.subCategory}</span></div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>供应商</Label>
                  <Input value={form.supplier} onChange={(e) => setForm({ ...form, supplier: e.target.value })} placeholder="供应商名称" />
                </div>
                <div className="space-y-2">
                  <Label>采购数量{selectedMaterial ? ` (${selectedMaterial.unitPurchase})` : ""}</Label>
                  <Input type="number" value={form.qty} onChange={(e) => setForm({ ...form, qty: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>采购单价{selectedMaterial ? ` (¥/${selectedMaterial.unitPurchase})` : ""}</Label>
                  <div className="relative">
                    <Input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} className="pr-16" />
                    {selectedMaterial && (
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted-foreground pointer-events-none">
                        元/{selectedMaterial.unitPurchase}
                      </span>
                    )}
                  </div>
                  {selectedMaterial && form.price && Number(form.price) > 0 && (
                    <p className="text-xs text-muted-foreground">
                      折合消耗单价：¥{(Number(form.price) / selectedMaterial.conversionRate).toFixed(4)} / {selectedMaterial.unitUsage}
                    </p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label>批次号</Label>
                  <Input value={form.batchNo} onChange={(e) => setForm({ ...form, batchNo: e.target.value })} placeholder="可选" />
                </div>
                <div className="space-y-2">
                  <Label>生产日期</Label>
                  <Input type="date" value={form.prodDate} onChange={(e) => setForm({ ...form, prodDate: e.target.value })} />
                </div>
                <div className="space-y-2">
                  <Label>保质期至</Label>
                  <Input type="date" value={form.expiryDate} onChange={(e) => setForm({ ...form, expiryDate: e.target.value })} />
                </div>
              </div>
            </div>
            {form.qty && form.price && Number(form.qty) > 0 && Number(form.price) > 0 && (
              <div className="flex justify-between items-center px-1 text-sm">
                <span className="text-muted-foreground">采购总额</span>
                <span className="font-mono font-semibold text-primary">¥{(Number(form.qty) * Number(form.price)).toFixed(2)}</span>
              </div>
            )}
            <Button
              onClick={handleInbound}
              disabled={!form.materialId || !form.qty || !form.price || inboundMutation.isPending}
              className="w-full mt-2"
            >
              {inboundMutation.isPending ? "提交中..." : "确认入库"}
            </Button>
          </DialogContent>
        </Dialog>
      </div>

      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-320px)]">
        <table className="w-full text-sm min-w-[800px]">
          <thead>
            <tr className="border-b border-border/30 text-muted-foreground text-left">
              <th className="py-3 px-3 font-medium">时间</th>
              <th className="py-3 px-3 font-medium">供应商</th>
              <th className="py-3 px-3 font-medium">物料</th>
              <th className="py-3 px-3 font-medium text-right">数量</th>
              <th className="py-3 px-3 font-medium text-right">采购单价 (¥/采购规格)</th>
              <th className="py-3 px-3 font-medium text-right">总额</th>
              <th className="py-3 px-3 font-medium">批次</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={7} className="py-12 text-center text-muted-foreground">加载中...</td></tr>
            ) : records.length === 0 ? (
              <tr><td colSpan={7} className="py-12 text-center text-muted-foreground">暂无入库记录</td></tr>
            ) : (
              records.map((r) => (
                <tr key={r.id} className="border-b border-border/10 hover:bg-muted/5">
                  <td className="py-3 px-3 text-muted-foreground text-xs whitespace-nowrap">{new Date(r.createdAt).toLocaleString("zh-CN")}</td>
                  <td className="py-3 px-3 text-foreground max-w-[160px] truncate" title={r.supplier}>{r.supplier}</td>
                  <td className="py-3 px-3 text-foreground max-w-[160px] truncate" title={r.materialName}>{r.materialName}</td>
                  <td className="py-3 px-3 text-right font-mono whitespace-nowrap">{r.purchaseQty} {r.unitPurchase}</td>
                  <td className="py-3 px-3 text-right font-mono whitespace-nowrap">¥{(r.unitPrice ?? 0).toFixed(2)}/{r.unitPurchase}</td>
                  <td className="py-3 px-3 text-right font-mono text-primary">¥{(r.totalCost ?? 0).toFixed(2)}</td>
                  <td className="py-3 px-3 text-muted-foreground text-xs">{r.batchNo || "-"}</td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function printDeliveryNote(note: DeliveryNote) {
  const printWindow = window.open("", "_blank", "width=600,height=800");
  if (!printWindow) return;
  printWindow.document.write(`
    <html><head><title>配送单 - ${note.logisticsNo}</title>
    <style>
      body { font-family: -apple-system, sans-serif; padding: 40px; color: #1a1a1a; }
      h1 { font-size: 22px; text-align: center; margin-bottom: 4px; }
      .sub { text-align: center; color: #888; font-size: 13px; margin-bottom: 24px; }
      .info { margin-bottom: 20px; }
      .info p { margin: 6px 0; font-size: 14px; }
      .info strong { display: inline-block; width: 80px; }
      table { width: 100%; border-collapse: collapse; margin-top: 12px; }
      th, td { border: 1px solid #ddd; padding: 8px 12px; font-size: 13px; text-align: left; }
      th { background: #f5f5f5; font-weight: 600; }
      td.qty { text-align: right; font-family: monospace; }
      .footer { margin-top: 40px; display: flex; justify-content: space-between; font-size: 13px; color: #666; }
      .footer div { width: 45%; }
      .footer .line { border-bottom: 1px solid #999; margin-top: 30px; }
      @media print { body { padding: 20px; } }
    </style></head><body>
    <h1>配送单</h1>
    <div class="sub">DELIVERY SLIP</div>
    <div class="info">
      <p><strong>配送单号</strong>${note.logisticsNo}</p>
      <p><strong>配送门店</strong>${note.storeName}</p>
      <p><strong>门店地址</strong>${note.storeAddress || "-"}</p>
      <p><strong>发货时间</strong>${note.shippedAt ? new Date(note.shippedAt).toLocaleString("zh-CN") : new Date().toLocaleString("zh-CN")}</p>
    </div>
    <table>
      <thead><tr><th>序号</th><th>物料名称</th><th>数量</th><th>单位</th></tr></thead>
      <tbody>
        ${note.items.map((item) => `
          <tr>
            <td>${item.seq}</td>
            <td>${item.materialName}</td>
            <td class="qty">${item.quantity.toLocaleString()}</td>
            <td>${item.unit}</td>
          </tr>
        `).join("")}
      </tbody>
    </table>
    <div class="footer">
      <div>发货人签字：<div class="line"></div></div>
      <div>收货人签字：<div class="line"></div></div>
    </div>
    </body></html>
  `);
  printWindow.document.close();
  printWindow.print();
}

function OutboundExecution() {
  const { data: outbounds = [], isLoading } = useHqOutbounds();
  const shipMutation = useShipHqOutbound();
  const fetchNoteMutation = useFetchDeliveryNote();
  const [shipDialogOpen, setShipDialogOpen] = useState(false);
  const [pendingOutboundId, setPendingOutboundId] = useState<string | null>(null);

  const handlePrint = (outboundId: string) => {
    fetchNoteMutation.mutate(outboundId, {
      onSuccess: (note) => printDeliveryNote(note),
      onError: () => toast.error("获取配送单失败"),
    });
  };

  const statusMap: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
    pending: { label: "待发货", variant: "destructive" },
    shipped: { label: "待配送", variant: "default" },
    delivered: { label: "已送达", variant: "secondary" },
    received: { label: "已签收", variant: "secondary" },
  };

  const statusGroups = [
    { key: "pending", title: "待发货", icon: "📦" },
    { key: "shipped", title: "待配送", icon: "🚚" },
    { key: "delivered", title: "已送达", icon: "📬" },
    { key: "received", title: "已签收", icon: "✅" },
  ];

  const grouped = statusGroups.map((g) => ({
    ...g,
    items: outbounds.filter((ob) => ob.status === g.key),
  }));

  return (
    <div className="space-y-6 overflow-y-auto max-h-[calc(100vh-220px)]">
      {isLoading ? (
        <p className="text-center text-muted-foreground py-12">加载中...</p>
      ) : outbounds.length === 0 ? (
        <p className="text-center text-muted-foreground py-12">暂无出库单据</p>
      ) : (
        grouped.map((group) => (
          <div key={group.key} className="space-y-3">
            <div className="flex items-center gap-2 border-b border-border/20 pb-2">
              <span>{group.icon}</span>
              <h3 className="text-sm font-semibold text-foreground">{group.title}</h3>
              <Badge variant="outline" className="text-xs">{group.items.length}</Badge>
            </div>
            {group.items.length === 0 ? (
              <p className="text-xs text-muted-foreground pl-6 py-2">暂无{group.title}单据</p>
            ) : (
              group.items.map((ob) => (
                <Card key={ob.id} className="bg-card border-border/30">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-foreground font-medium">{ob.storeName}</span>
                        <Badge variant={statusMap[ob.status]?.variant || "outline"}>
                          {statusMap[ob.status]?.label || ob.status}
                        </Badge>
                        {ob.logisticsNo && (
                          <span className="text-xs text-muted-foreground font-mono">配送单号: {ob.logisticsNo}</span>
                        )}
                      </div>
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs text-muted-foreground">{new Date(ob.createdAt).toLocaleString("zh-CN")}</span>
                        {ob.status === "shipped" && (
                          <Button
                            size="sm" variant="outline" className="text-xs h-7"
                            onClick={() => handlePrint(ob.id)}
                            disabled={fetchNoteMutation.isPending}
                          >
                            <Printer className="w-3.5 h-3.5 mr-1" />打印配送单
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {ob.items.map((item) => (
                        <span key={item.id} className="text-xs bg-muted/20 px-2 py-1 rounded text-muted-foreground">
                          {item.materialName} × {item.quantity} {item.unitUsage}
                        </span>
                      ))}
                    </div>
                    {ob.status === "pending" && (
                      <Button
                        size="sm" variant="default"
                        onClick={() => { setPendingOutboundId(ob.id); setShipDialogOpen(true); }}
                        disabled={shipMutation.isPending}
                      >
                        <Truck className="w-4 h-4 mr-1" />确认发货
                      </Button>
                    )}
                  </CardContent>
                </Card>
              ))
            )}
          </div>
        ))
      )}

      <DeadlineDialog
        open={shipDialogOpen}
        onOpenChange={setShipDialogOpen}
        onConfirm={(deadlineAt) => {
          if (!pendingOutboundId) return;
          shipMutation.mutate(
            { outboundId: pendingOutboundId, deadlineAt },
            {
              onSuccess: () => { setShipDialogOpen(false); toast.success("已确认发货", { description: "配送单号已生成" }); },
              onError: (e) => {
                if (isApiError(e) && e.code === ERROR_CODES.HQ_INVENTORY_INSUFFICIENT) {
                  toast.error("总仓库存不足，请先采购入库");
                } else {
                  toast.error("发货失败", { description: e.message });
                }
              },
            }
          );
        }}
        loading={shipMutation.isPending}
      />
    </div>
  );
}

function DirectLedger() {
  const { data: records = [], isLoading } = useDirectSupplyLedger();

  return (
    <div className="space-y-4">
      <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-280px)]">
        <table className="w-full text-sm min-w-[760px]">
          <thead>
            <tr className="border-b border-border/30 text-muted-foreground text-left">
              <th className="py-3 px-3 font-medium">指令日期</th>
              <th className="py-3 px-3 font-medium">供应商</th>
              <th className="py-3 px-3 font-medium">门店</th>
              <th className="py-3 px-3 font-medium">物料</th>
              <th className="py-3 px-3 font-medium text-right">指令数量</th>
              <th className="py-3 px-3 font-medium">状态</th>
            </tr>
          </thead>
          <tbody>
            {isLoading ? (
              <tr><td colSpan={6} className="py-12 text-center text-muted-foreground">加载中...</td></tr>
            ) : records.length === 0 ? (
              <tr><td colSpan={6} className="py-12 text-center text-muted-foreground">暂无直供流水</td></tr>
            ) : (
              records.map((r) => (
                <tr key={r.id} className="border-b border-border/10 hover:bg-muted/5">
                  <td className="py-3 px-3 text-muted-foreground text-xs">{r.instructionDate?.slice(0, 10)}</td>
                  <td className="py-3 px-3 text-foreground max-w-[160px] truncate" title={r.supplier}>{r.supplier}</td>
                  <td className="py-3 px-3 text-foreground max-w-[160px] truncate" title={r.storeName}>{r.storeName}</td>
                  <td className="py-3 px-3 text-foreground max-w-[160px] truncate" title={r.materialName}>{r.materialName}</td>
                  <td className="py-3 px-3 text-right font-mono whitespace-nowrap">{r.orderQty} {r.unitPurchase}</td>
                  <td className="py-3 px-3">
                    <Badge variant={r.status === "confirmed" ? "secondary" : r.status === "ordered" ? "outline" : "default"}>
                      {(() => {
                        const map: Record<string, string> = {
                          ordered: "已下达",
                          confirmed: "已确认",
                          delivered: "已送达",
                          cancelled: "已取消",
                          pending: "待处理",
                        };
                        return map[r.status] ?? r.status;
                      })()}
                    </Badge>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function SupplyHQWarehouse() {
  return (
    <div className="h-full space-y-6">
      <div className="flex items-center gap-3">
        <Link to="/supply" className="text-muted-foreground hover:text-foreground transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </Link>
        <Warehouse className="w-6 h-6 text-primary" />
        <h1 className="text-2xl font-bold text-foreground">总部库存管理</h1>
      </div>

      <Tabs defaultValue="stock" className="space-y-4">
        <TabsList className="bg-muted/20 border border-border/30">
          <TabsTrigger value="stock" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <Warehouse className="w-4 h-4 mr-1.5" />实仓看板
          </TabsTrigger>
          <TabsTrigger value="inbound" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <PackagePlus className="w-4 h-4 mr-1.5" />采购入库
          </TabsTrigger>
          <TabsTrigger value="outbound" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <Truck className="w-4 h-4 mr-1.5" />出库执行
          </TabsTrigger>
          <TabsTrigger value="direct" className="data-[state=active]:bg-primary/20 data-[state=active]:text-primary">
            <FileText className="w-4 h-4 mr-1.5" />直供流水
          </TabsTrigger>
        </TabsList>

        <TabsContent value="stock"><StockOverview /></TabsContent>
        <TabsContent value="inbound"><InboundManagement /></TabsContent>
        <TabsContent value="outbound"><OutboundExecution /></TabsContent>
        <TabsContent value="direct"><DirectLedger /></TabsContent>
      </Tabs>
    </div>
  );
}
