import { useState, useMemo } from "react";
import { Truck, Download, Rocket, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { format } from "date-fns";
import {
  useReplenishmentSuggestions,
  useReplenishmentExport,
  useDispatchReplenishment,
} from "@/hooks/use-supply-push";
import { DeadlineDialog } from "@/components/supply/DeadlineDialog";

export default function SupplyPush() {
  const [editedQty, setEditedQty] = useState<Record<string, Record<string, number>>>({});
  const [deadlineDialogOpen, setDeadlineDialogOpen] = useState(false);

  const { data, isLoading } = useReplenishmentSuggestions();
  const exportMutation = useReplenishmentExport();
  const dispatchMutation = useDispatchReplenishment();

  const summary = data?.summary;
  const stores = data?.stores ?? [];

  const getFinalQty = (storeId: string, materialId: string, apiQty: number) =>
    editedQty[storeId]?.[materialId] ?? apiQty;

  const handleQtyEdit = (storeId: string, materialId: string, value: number) => {
    setEditedQty((prev) => ({
      ...prev,
      [storeId]: { ...prev[storeId], [materialId]: value },
    }));
  };

  const dispatchStores = useMemo(() =>
    stores
      .map((store) => ({
        storeId: store.storeId,
        materials: store.materials
          .map((mat) => ({
            materialId: mat.materialId,
            finalQty: editedQty[store.storeId]?.[mat.materialId] ?? mat.finalQty,
          }))
          .filter((m) => m.finalQty > 0),
      }))
      .filter((s) => s.materials.length > 0),
    [stores, editedQty]
  );

  const totalItems = useMemo(
    () => dispatchStores.reduce((sum, s) => sum + s.materials.length, 0),
    [dispatchStores]
  );

  const handleExport = () => {
    exportMutation.mutate(undefined, {
      onSuccess: () => toast.success("Excel 已导出"),
      onError: () => toast.error("导出失败"),
    });
  };

  const handleDispatch = () => {
    if (dispatchStores.length === 0) { toast.error("没有需要配送的物料"); return; }
    setDeadlineDialogOpen(true);
  };

  const handleDispatchConfirm = (deadlineAt?: string) => {
    dispatchMutation.mutate(
      { stores: dispatchStores.map((s) => ({ ...s, deadlineAt })) },
      {
        onSuccess: () => {
          setDeadlineDialogOpen(false);
          toast.success("已发货", {
            description: summary?.estimatedDeliveryDate ? `预计到达 ${summary.estimatedDeliveryDate}` : undefined,
          });
          setEditedQty({});
        },
        onError: (e: Error) => toast.error("发货失败", { description: e.message }),
      }
    );
  };

  if (isLoading) {
    return (
      <div className="h-full flex items-center justify-center text-muted-foreground">
        加载中...
      </div>
    );
  }

  return (
    <div className="min-h-full space-y-6 pb-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Truck className="w-6 h-6 text-primary" />
          <h1 className="text-2xl font-bold text-foreground">智能推配中心</h1>
        </div>
        <div className="flex items-center gap-3">
          <Button
            variant="outline"
            onClick={handleExport}
            disabled={exportMutation.isPending}
            className="gap-2"
          >
            <Download className="w-4 h-4" />
            {exportMutation.isPending ? "导出中..." : "导出 Excel"}
          </Button>
          <Button
            onClick={handleDispatch}
            disabled={dispatchMutation.isPending || totalItems === 0}
            className="gap-2 bg-primary hover:bg-primary/90"
          >
            <Rocket className="w-4 h-4" />
            {dispatchMutation.isPending ? "激活中..." : "激活配送"}
          </Button>
        </div>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Card className="bg-[#1A1A1A] border-[#333333]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">待配送门店</CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-3xl font-mono font-bold text-foreground">
              {dispatchStores.length}
            </span>
          </CardContent>
        </Card>
        <Card className="bg-[#1A1A1A] border-[#333333]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">物料项数</CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-3xl font-mono font-bold text-foreground">{totalItems}</span>
          </CardContent>
        </Card>
        <Card className="bg-[#1A1A1A] border-[#333333]">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm text-muted-foreground">预计到达</CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-3xl font-mono font-bold text-primary">
              {summary?.estimatedDeliveryDate
                ? format(new Date(summary.estimatedDeliveryDate), "MM/dd")
                : "--"}
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Store tables */}
      <div className="space-y-6">
        {stores.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-muted-foreground">
            <Package className="w-12 h-12 mb-4 opacity-50" />
            <p>暂无待配送数据</p>
          </div>
        ) : (
          stores.map((store) => (
            <Card key={store.storeId} className="bg-[#121212] border-[#333333]">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Package className="w-5 h-5 text-primary shrink-0" />
                    <CardTitle className="text-lg truncate">{store.storeName}</CardTitle>
                    {store.urgent && (
                      <Badge variant="destructive" className="text-xs shrink-0">紧急</Badge>
                    )}
                  </div>
                  <span className="text-sm text-muted-foreground truncate max-w-[40%]">{store.storeAddress}</span>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <TableHeader>
                    <TableRow className="border-[#333333] hover:bg-transparent">
                      <TableHead className="text-muted-foreground">物料名称</TableHead>
                      <TableHead className="text-muted-foreground text-right">当前库存</TableHead>
                      <TableHead className="text-muted-foreground text-right">建议补货</TableHead>
                      <TableHead className="text-muted-foreground text-right">主动追加</TableHead>
                      <TableHead className="text-muted-foreground text-right">最终发货量</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {store.materials.map((mat) => {
                      const finalQty = getFinalQty(store.storeId, mat.materialId, mat.finalQty);
                      return (
                        <TableRow key={mat.materialId} className="border-[#333333]">
                          <TableCell className="font-medium">
                            {mat.materialName}
                            <span className="ml-2 text-xs text-muted-foreground">{mat.unitPurchase}</span>
                          </TableCell>
                          <TableCell className="text-right font-mono text-muted-foreground">
                            {mat.currentQty}
                          </TableCell>
                          <TableCell className="text-right font-mono">
                            {mat.suggestedQty}
                          </TableCell>
                          <TableCell className="text-right">
                            {mat.merchantAddQty > 0 ? (
                              <Badge variant="secondary" className="bg-[#7F00FF]/20 text-[#7F00FF] font-mono">
                                +{mat.merchantAddQty}
                              </Badge>
                            ) : (
                              <span className="text-muted-foreground font-mono">0</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right">
                            <Input
                              type="number"
                              min={0}
                              value={finalQty}
                              onChange={(e) =>
                                handleQtyEdit(
                                  store.storeId,
                                  mat.materialId,
                                  parseInt(e.target.value) || 0
                                )
                              }
                              className="w-24 ml-auto text-right font-mono bg-[#0A0A0A] border-[#333333]"
                            />
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </CardContent>
            </Card>
          ))
        )}
      </div>

      <DeadlineDialog
        open={deadlineDialogOpen}
        onOpenChange={setDeadlineDialogOpen}
        onConfirm={handleDispatchConfirm}
        loading={dispatchMutation.isPending}
      />
    </div>
  );
}
